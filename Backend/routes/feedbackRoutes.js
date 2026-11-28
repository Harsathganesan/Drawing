const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback');

// @route   POST api/feedback
// @desc    Submit feedback/contact form
// @access  Public
router.post('/', async (req, res) => {
  try {
    const { name, email, message } = req.body;

    // Basic validation
    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });
    }

    const newFeedback = new Feedback({
      name,
      email,
      message
    });

    const savedFeedback = await newFeedback.save();

    res.status(201).json({
      success: true,
      data: savedFeedback,
      message: 'Feedback submitted successfully'
    });
  } catch (error) {
    console.error('Feedback Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: error.message
    });
  }
});

// @route   GET api/feedback
// @desc    Get all feedback
router.get('/', async (req, res) => {
  try {
    const feedbacks = await Feedback.find().sort({ createdAt: -1 });
    // Return array directly for Admin Panel compatibility
    res.status(200).json(feedbacks);
  } catch (error) {
    console.error('Fetch Feedback Error:', error);
    res.status(500).json([]); // Return empty array on error
  }
});

// @route   DELETE api/feedback/:id
// @desc    Delete feedback message from MongoDB
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Feedback.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }
    res.status(200).json({ success: true, message: 'Feedback deleted' });
  } catch (error) {
    console.error('Delete Feedback Error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete feedback' });
  }
});

module.exports = router;
