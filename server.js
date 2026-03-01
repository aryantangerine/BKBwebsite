require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Email transporter (configured via .env)
let transporter = null;
if (process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: parseInt(process.env.EMAIL_PORT) || 587,
        secure: process.env.EMAIL_SECURE === 'true',
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });
    console.log('Email transporter configured');
} else {
    console.log('Email not configured — form submissions will be logged to console only');
}

// Contact form endpoint
app.post('/api/contact', async (req, res) => {
    const { name, email, phone, message } = req.body;

    // Validation
    if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Name is required' });
    }
    if (!email || !email.trim()) {
        return res.status(400).json({ error: 'Email is required' });
    }
    // Basic email format check
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Please enter a valid email address' });
    }

    const submission = {
        name: name.trim(),
        email: email.trim(),
        phone: phone ? phone.trim() : 'Not provided',
        message: message ? message.trim() : 'No message provided',
        timestamp: new Date().toISOString(),
    };

    console.log('New booking request:', submission);

    // Send email if configured
    if (transporter) {
        try {
            await transporter.sendMail({
                from: `"Contour Website" <${process.env.EMAIL_USER}>`,
                to: process.env.EMAIL_TO || process.env.EMAIL_USER,
                replyTo: submission.email,
                subject: `New Discovery Call Request — ${submission.name}`,
                html: `
                    <h2>New Discovery Call Request</h2>
                    <table style="border-collapse:collapse;width:100%;max-width:500px;">
                        <tr><td style="padding:8px;font-weight:bold;border-bottom:1px solid #eee;">Name</td><td style="padding:8px;border-bottom:1px solid #eee;">${submission.name}</td></tr>
                        <tr><td style="padding:8px;font-weight:bold;border-bottom:1px solid #eee;">Email</td><td style="padding:8px;border-bottom:1px solid #eee;"><a href="mailto:${submission.email}">${submission.email}</a></td></tr>
                        <tr><td style="padding:8px;font-weight:bold;border-bottom:1px solid #eee;">Phone</td><td style="padding:8px;border-bottom:1px solid #eee;">${submission.phone}</td></tr>
                        <tr><td style="padding:8px;font-weight:bold;border-bottom:1px solid #eee;">Message</td><td style="padding:8px;border-bottom:1px solid #eee;">${submission.message}</td></tr>
                        <tr><td style="padding:8px;font-weight:bold;">Submitted</td><td style="padding:8px;">${submission.timestamp}</td></tr>
                    </table>
                `,
                text: `New Discovery Call Request\n\nName: ${submission.name}\nEmail: ${submission.email}\nPhone: ${submission.phone}\nMessage: ${submission.message}\nSubmitted: ${submission.timestamp}`,
            });
            console.log('Email sent successfully');
        } catch (err) {
            console.error('Email send failed:', err.message);
            // Still return success — the data was logged
        }
    }

    res.json({ success: true, message: 'Thank you! We\'ll be in touch within 24 hours.' });
});

// Catch-all: serve index.html for any unmatched route
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Contour server running on http://localhost:${PORT}`);
});
