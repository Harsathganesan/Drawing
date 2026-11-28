// routes/orderRoutes.js
const express = require('express');
const crypto = require('crypto');
const Order = require('../models/Order');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { storage, isCloudinaryConfigured } = require('../config/cloudinary');
const { sendOrderToN8n } = require('../utils/n8nService');
const { sendOrderStatusSms } = require('../utils/twilioService');
const router = express.Router();

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// ===== UPLOAD IMAGE =====
// POST /api/orders/upload
router.post('/upload', (req, res, next) => {
    if (!isCloudinaryConfigured) {
        return res.status(503).json({
            success: false,
            message: 'Cloudinary is not configured. Please add CLOUD_NAME, API_KEY, and API_SECRET to your environment variables.'
        });
    }
    next();
}, upload.single('photo'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'No file uploaded' });
        }
        
        // Return the Cloudinary URL
        res.status(200).json({
            success: true,
            data: {
                url: req.file.path, // Cloudinary URL is in req.file.path
                filename: req.file.filename
            }
        });
    } catch (error) {
        console.error('Upload Error:', error);
        res.status(500).json({ success: false, message: 'Upload failed', error: error.message });
    }
});

// ===== CREATE ORDER =====
// POST /api/orders
router.post('/', async (req, res) => {
    try {
        console.log("Order API called");
        console.log('📦 Server received a POST request at /api/orders');
        console.log('Origin:', req.get('origin') || 'Internal');
        console.log('Content-Type:', req.get('content-type'));

        if (!process.env.MONGODB_URI) {
             console.error('❌ MONGODB_URI is not defined in environment!');
        }

        // Validation for body content
        if (!req.body || Object.keys(req.body).length === 0) {
            console.error('❌ Request body is empty');
            return res.status(400).json({ success: false, message: 'Request body is empty' });
        }

        // Map frontend fields to model fields (Support both old and new naming)
        const orderData = {
            customerName: req.body.customerName || req.body.name,
            customerEmail: req.body.customerEmail || req.body.email,
            customerPhone: req.body.customerPhone || req.body.phone,
            drawingType: req.body.drawingType,
            size: req.body.size,
            quantity: parseInt(req.body.quantity) || 1,
            price: Number(req.body.price || req.body.totalAmount || 0),
            totalAmount: Number(req.body.totalAmount || req.body.price || 0),
            description: req.body.description || req.body.message || '',
            specialInstructions: req.body.specialInstructions || '',
            paymentMethod: req.body.paymentMethod || 'online',
            referenceImage: req.body.referenceImage || '',
            // Backup fields for model compatibility
            email: req.body.email || req.body.customerEmail,
            phone: req.body.phone || req.body.customerPhone,
            message: req.body.message || req.body.description
        };

        console.log('Processing Order for:', orderData.customerName);

        // Validation - ensure required fields are present
        const requiredFields = ['customerName', 'customerEmail', 'customerPhone', 'drawingType', 'size'];
        const missingFields = [];
        for (const field of requiredFields) {
            if (!orderData[field]) {
                missingFields.push(field);
            }
        }

        if (missingFields.length > 0) {
            console.error('❌ Missing required fields:', missingFields);
            return res.status(400).json({ 
                success: false, 
                message: `Required fields are missing: ${missingFields.join(', ')}`,
                received: req.body 
            });
        }

async function getNextOrderNumber() {
    const year = new Date().getFullYear();
    const countersCol = Order.db.collection('counters');
    const existingCounter = await countersCol.findOne({ _id: 'order_seq' });

    if (!existingCounter) {
        const existingOrders = await Order.find({}, { orderNumber: 1 }).lean();
        let maxSeq = 0;
        for (const ord of existingOrders) {
            const num = String(ord.orderNumber || '');
            if (/^\d{7,}$/.test(num)) {
                const seqPart = parseInt(num.slice(4), 10);
                if (!Number.isNaN(seqPart) && seqPart > maxSeq) maxSeq = seqPart;
            }
        }
        await countersCol.updateOne(
            { _id: 'order_seq' },
            { $setOnInsert: { seq: maxSeq } },
            { upsert: true }
        );
    }

    const result = await countersCol.findOneAndUpdate(
        { _id: 'order_seq' },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: 'after' }
    );
    const seq = result?.seq ?? result?.value?.seq ?? 1;
    return `${year}${String(seq).padStart(3, '0')}`;
}

        // Generate sequential order ID (e.g. 2026001, continuing across years like 2027002)
        orderData.orderNumber = await getNextOrderNumber();

        // Create and save to MongoDB
        const order = new Order(orderData);
        const savedOrder = await order.save();

        console.log('✅ Order saved successfully to DB! ID:', savedOrder._id);

        // Fire n8n webhook asynchronously so the customer doesn't wait on external webhook latency
        sendOrderToN8n(savedOrder).catch((err) => {
            console.error('Background n8n trigger error:', err.message);
        });

        res.status(201).json({
            success: true,
            message: '✅ Order placed successfully!',
            orderId: savedOrder._id,
            orderNumber: savedOrder.orderNumber,
            status: savedOrder.status,
            n8nTriggered: true
        });

    } catch (error) {
        // Log the actual error to the console (and file when writable) for debugging
        const errorLog = `[${new Date().toISOString()}] ORDER SAVE FAILED: ${error.message}\n${error.stack}\n\n`;
        try {
            fs.appendFileSync(path.join(__dirname, '..', 'error.log'), errorLog);
        } catch (_) {}
        
        console.error('❌ CRITICAL ORDER SAVE ERROR:', error);
        
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation Failed',
                errors: messages
            });
        }

        res.status(500).json({ 
            success: false, 
            message: "Internal Server Error during order saving", 
            error: error.message 
        });
    }
});

// ===== GET ALL ORDERS =====
// GET /api/orders
router.get('/', async (req, res) => {
    try {
        // Pagination parameters
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        // Get orders (status filter removed)
        const orders = await Order.find()
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .select('-__v'); // Exclude version field

        // Return array directly for Admin Panel compatibility
        res.status(200).json(orders);

    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json([]); // Return empty array on error for admin stability
    }
});

// ===== TRACK ORDER BY ORDER NUMBER =====
// GET /api/orders/track/:orderNumber
router.get('/track/:orderNumber', async (req, res) => {
    try {
        const cleanNumber = String(req.params.orderNumber || '').replace(/^#/, '').trim();
        if (!cleanNumber) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid Order ID.'
            });
        }

        const escaped = cleanNumber.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const order = await Order.findOne({
            $or: [
                { orderNumber: { $regex: new RegExp(`^${escaped}$`, 'i') } },
                { orderNumber: { $regex: new RegExp(`^ORD-${escaped}$`, 'i') } }
            ]
        }).lean();

        if (!order) {
            return res.status(404).json({
                success: false,
                message: `No order found with ID "${cleanNumber}".`
            });
        }

        res.json({
            success: true,
            order: {
                orderNumber: order.orderNumber,
                customerName: order.customerName,
                drawingType: order.drawingType,
                size: order.size,
                status: order.status || 'Pending',
                totalAmount: order.totalAmount ?? order.price ?? 0,
                orderDate: order.orderDate || order.createdAt,
                statusUpdatedAt: order.statusUpdatedAt || order.updatedAt
            }
        });
    } catch (error) {
        console.error('Error tracking order:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to track order.'
        });
    }
});

// ===== GET SINGLE ORDER =====
// GET /api/orders/:id
router.get('/:id', async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        res.json({
            success: true,
            order: order
        });

    } catch (error) {
        console.error('Error fetching order:', error);

        // Check if ID is valid
        if (error.kind === 'ObjectId') {
            return res.status(400).json({
                success: false,
                message: 'Invalid order ID format'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Failed to fetch order',
            error: error.message
        });
    }
});

// ===== UPDATE ORDER =====
// PUT /api/orders/:id (Updated - removed status updates)
router.put('/:id', async (req, res) => {
    try {
        const updates = {
            customerName: req.body.customerName,
            customerEmail: req.body.customerEmail,
            customerPhone: req.body.customerPhone,
            drawingType: req.body.drawingType,
            size: req.body.size,
            price: req.body.price,
            description: req.body.description,
            specialInstructions: req.body.specialInstructions,
            paymentMethod: req.body.paymentMethod,
            deliveryDate: req.body.deliveryDate,
            status: req.body.status
        };

        // Remove undefined fields
        Object.keys(updates).forEach(key => updates[key] === undefined && delete updates[key]);

        const updatedOrder = await Order.findByIdAndUpdate(
            req.params.id,
            updates,
            { new: true, runValidators: true }
        );

        if (!updatedOrder) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        console.log('✅ Order updated:', updatedOrder._id);

        res.json({
            success: true,
            message: 'Order updated successfully',
            order: updatedOrder
        });

    } catch (error) {
        console.error('Error updating order:', error);

        if (error.kind === 'ObjectId') {
            return res.status(400).json({
                success: false,
                message: 'Invalid order ID format'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Failed to update order',
            error: error.message
        });
    }
});

// ===== SECURED TELEGRAM / N8N ACCEPT & DECLINE DECISION =====
// POST or PATCH /api/orders/:id/decision
async function handleOrderDecision(req, res) {
    try {
        const expectedSecret = process.env.N8N_ADMIN_SECRET;
        if (!expectedSecret) {
            return res.status(500).json({
                success: false,
                message: 'Server configuration error: N8N_ADMIN_SECRET is not set.'
            });
        }

        const providedSecret =
            req.headers['x-admin-secret'] ||
            (req.headers['authorization']?.startsWith('Bearer ')
                ? req.headers['authorization'].slice(7).trim()
                : '') ||
            req.body?.adminSecret ||
            '';

        const expectedBuf = Buffer.from(String(expectedSecret), 'utf8');
        const providedBuf = Buffer.from(String(providedSecret), 'utf8');

        if (
            expectedBuf.length !== providedBuf.length ||
            !crypto.timingSafeEqual(expectedBuf, providedBuf)
        ) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized: Invalid admin secret.'
            });
        }

        // Optional Telegram user ID allowlist check
        const allowedTelegramId = process.env.TELEGRAM_ADMIN_CHAT_ID;
        if (allowedTelegramId) {
            const incomingTelegramId = String(
                req.body?.telegramUserId ||
                req.body?.telegram_user_id ||
                req.headers['x-telegram-user-id'] ||
                ''
            ).trim();

            if (!incomingTelegramId || incomingTelegramId !== String(allowedTelegramId).trim()) {
                return res.status(403).json({
                    success: false,
                    message: 'Forbidden: Telegram user is not authorized to approve/decline orders.'
                });
            }
        }

        const rawDecision = String(req.body?.decision || req.body?.action || req.body?.status || '')
            .trim()
            .toLowerCase();

        let targetStatus = null;
        if (rawDecision === 'accept' || rawDecision === 'accepted') {
            targetStatus = 'Accepted';
        } else if (rawDecision === 'decline' || rawDecision === 'declined') {
            targetStatus = 'Declined';
        } else {
            return res.status(400).json({
                success: false,
                message: 'Invalid decision. Use "accept" or "decline".'
            });
        }

        const orderId = req.params.id;
        if (!Order.base.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid order ID format.'
            });
        }

        // Atomic conditional update prevents duplicate Accept/Decline race conditions
        const updatedBy = req.body?.telegramUserId
            ? `telegram:${req.body.telegramUserId}`
            : 'n8n-telegram-admin';

        const updatedOrder = await Order.findOneAndUpdate(
            { _id: orderId, status: 'Pending' },
            {
                $set: {
                    status: targetStatus,
                    statusUpdatedAt: new Date(),
                    statusUpdatedBy: updatedBy
                }
            },
            { new: true }
        );

        if (!updatedOrder) {
            const existingOrder = await Order.findById(orderId);
            if (!existingOrder) {
                return res.status(404).json({
                    success: false,
                    message: 'Order not found.'
                });
            }
            return res.status(409).json({
                success: false,
                alreadyProcessed: true,
                currentStatus: existingOrder.status,
                orderId: existingOrder._id,
                orderNumber: existingOrder.orderNumber,
                message: `Order has already been ${existingOrder.status}. Duplicate action blocked.`
            });
        }

        // Trigger customer SMS via Twilio only if not already sent
        let smsResult = { sent: false, status: 'not_sent', error: null };
        if (!updatedOrder.customerSmsSent) {
            smsResult = await sendOrderStatusSms(updatedOrder, targetStatus);
            await Order.findByIdAndUpdate(updatedOrder._id, {
                $set: {
                    customerSmsSent: smsResult.sent,
                    customerSmsStatus: smsResult.status,
                    customerSmsSid: smsResult.sid || '',
                    customerSmsError: smsResult.error || ''
                }
            }).catch(() => {});
        }

        return res.status(200).json({
            success: true,
            message: `Order ${targetStatus} successfully.`,
            orderId: updatedOrder._id,
            orderNumber: updatedOrder.orderNumber,
            status: updatedOrder.status,
            customerName: updatedOrder.customerName,
            customerPhone: updatedOrder.customerPhone,
            drawingType: updatedOrder.drawingType,
            amount: updatedOrder.totalAmount ?? updatedOrder.price ?? 0,
            smsSent: smsResult.sent,
            smsStatus: smsResult.status,
            smsSid: smsResult.sid || null,
            smsError: smsResult.error || null
        });
    } catch (error) {
        console.error('❌ Decision Endpoint Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Failed to process order decision.',
            error: error.message
        });
    }
}

router.post('/:id/decision', handleOrderDecision);
router.patch('/:id/decision', handleOrderDecision);

// ===== DELETE ORDER =====
// DELETE /api/orders/:id
router.delete('/:id', async (req, res) => {
    try {
        const deletedOrder = await Order.findByIdAndDelete(req.params.id);

        if (!deletedOrder) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        console.log('✅ Order deleted:', deletedOrder._id);

        res.json({
            success: true,
            message: 'Order deleted successfully'
        });

    } catch (error) {
        console.error('Error deleting order:', error);

        if (error.kind === 'ObjectId') {
            return res.status(400).json({
                success: false,
                message: 'Invalid order ID format'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Failed to delete order',
            error: error.message
        });
    }
});

// ===== GET ORDERS STATISTICS =====
// GET /api/orders/stats/summary (Updated - removed status-based calculations)
router.get('/stats/summary', async (req, res) => {
    try {
        const stats = await Order.aggregate([
            {
                $group: {
                    _id: null,
                    totalOrders: { $sum: 1 },
                    totalRevenue: { $sum: '$price' }, // Removed quantity multiplication
                    averageOrderValue: { $avg: '$price' }
                    // Note: status-based counts removed
                }
            }
        ]);

        // Get counts by drawing type
        const typeStats = await Order.aggregate([
            {
                $group: {
                    _id: '$drawingType',
                    count: { $sum: 1 },
                    revenue: { $sum: '$price' } // Removed quantity multiplication
                }
            },
            { $sort: { count: -1 } }
        ]);

        res.json({
            success: true,
            summary: stats[0] || {
                totalOrders: 0,
                totalRevenue: 0,
                averageOrderValue: 0
            },
            byType: typeStats
        });

    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch statistics',
            error: error.message
        });
    }
});

module.exports = router;