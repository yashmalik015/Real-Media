import nodemailer from 'nodemailer';
import twilio from 'twilio';

// Initialize Email Transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.SMTP_EMAIL,
    pass: process.env.SMTP_PASSWORD,
  }
});

// Initialize Twilio Client
const twilioClient = process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;

export const sendPurchaseNotifications = async (projectData) => {
  try {
    const { title, service, servicePlan, totalAmount, answersJson } = projectData;
    let answers = {};
    try {
      answers = JSON.parse(answersJson);
    } catch (e) {
      // Ignore
    }

    const customerName = answers.name || 'A customer';
    const customerEmail = answers.email || 'N/A';
    const customerPhone = answers.phone || 'N/A';
    
    // --- 1. Send Email Notification ---
    const mailOptions = {
      from: process.env.SMTP_EMAIL || 'yashmalik015@gmail.com',
      to: 'yashmalik015@gmail.com, assetsweber@assetsweber.com',
      subject: `New Skill Plan Purchase: ${title}`,
      text: `Hello,

A new skill plan/package has been purchased on your website.

Project Details:
- Title: ${title}
- Service: ${service}
- Plan: ${servicePlan}
- Amount: ₹${totalAmount}

Customer Details:
- Name: ${customerName}
- Email: ${customerEmail}
- Phone: ${customerPhone}

View more details in the admin portal.

Best,
Your Website Notifier`
    };

    if (process.env.SMTP_PASSWORD) {
      await transporter.sendMail(mailOptions);
      console.log('Purchase email sent successfully.');
    } else {
      console.log('Skipping email notification: SMTP_PASSWORD is not set.');
    }

    // --- 2. Send WhatsApp Notification ---
    if (twilioClient && process.env.TWILIO_WHATSAPP_NUMBER) {
      const waMessage = `*New Skill Plan Purchase!*\n\n*Title:* ${title}\n*Plan:* ${servicePlan}\n*Amount:* ₹${totalAmount}\n\n*Customer Name:* ${customerName}\n*Customer Email:* ${customerEmail}\n*Customer Phone:* ${customerPhone}`;

      await twilioClient.messages.create({
        body: waMessage,
        from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`, // e.g., whatsapp:+14155238886
        to: 'whatsapp:+919416085060' // User requested number 9416085060, using +91 country code assuming India
      });
      console.log('Purchase WhatsApp message sent successfully.');
    } else {
      console.log('Skipping WhatsApp notification: Twilio credentials or WhatsApp number not configured.');
    }

  } catch (error) {
    console.error('Error sending purchase notifications:', error);
  }
};

export const sendInquiryNotification = async (inquiryData) => {
  try {
    const { name, email, phone, company, service, description } = inquiryData;
    
    // --- 1. Send Email Notification ---
    const mailOptions = {
      from: process.env.SMTP_EMAIL || 'yashmalik015@gmail.com',
      to: 'yashmalik015@gmail.com, assetsweber@assetsweber.com',
      subject: `New Contact Form Inquiry: ${name}`,
      text: `Hello,

A new inquiry has been submitted via the Command Center Contact form.

Client Details:
- Name: ${name || 'N/A'}
- Email: ${email || 'N/A'}
- Phone: ${phone || 'N/A'}
- Company: ${company || 'N/A'}

Project Details:
- Service Needed: ${service || 'N/A'}
- Description: ${description || 'N/A'}

View more details in the admin Request CRM.

Best,
Your Website Notifier`
    };

    if (process.env.SMTP_PASSWORD) {
      await transporter.sendMail(mailOptions);
      console.log('Inquiry email sent successfully.');
    } else {
      console.log('Skipping email notification: SMTP_PASSWORD is not set.');
    }

    // --- 2. Send WhatsApp Notification ---
    if (twilioClient && process.env.TWILIO_WHATSAPP_NUMBER) {
      const waMessage = `*New Contact Inquiry!*\n\n*Name:* ${name}\n*Email:* ${email}\n*Phone:* ${phone}\n*Service:* ${service}\n\n*Description:*\n${description}`;

      await twilioClient.messages.create({
        body: waMessage,
        from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`, 
        to: 'whatsapp:+919416085060' 
      });
      console.log('Inquiry WhatsApp message sent successfully.');
    } else {
      console.log('Skipping WhatsApp notification: Twilio credentials or WhatsApp number not configured.');
    }

  } catch (error) {
    console.error('Error sending inquiry notifications:', error);
  }
};

export const sendVerificationEmail = async (email, otp) => {
  try {
    const mailOptions = {
      from: process.env.SMTP_EMAIL || 'yashmalik015@gmail.com',
      to: email,
      subject: `Your Verification Code for Real-Media`,
      text: `Hello,

Your email verification code is: ${otp}

Please enter this code on the website to verify your account. It will expire in 10 minutes.

Best,
Real-Media Team`
    };
    if (process.env.SMTP_PASSWORD) {
      await transporter.sendMail(mailOptions);
      console.log(`Verification email sent successfully to ${email}`);
      return true;
    } else {
      console.log('Skipping verification email: SMTP_PASSWORD is not set.');
      return false;
    }
  } catch (error) {
    console.error('Error sending verification email:', error);
    return false;
  }
};

export const sendVerificationSMS = async (phone, otp) => {
  try {
    if (twilioClient && process.env.TWILIO_PHONE_NUMBER) { // assuming a twilio phone number is used for sms
      await twilioClient.messages.create({
        body: `Your Real-Media verification code is: ${otp}. It will expire in 10 minutes.`,
        from: process.env.TWILIO_PHONE_NUMBER, 
        to: phone.startsWith('+') ? phone : `+${phone}`
      });
      console.log(`Verification SMS sent successfully to ${phone}`);
      return true;
    } else {
      console.log('Skipping verification SMS: Twilio client or TWILIO_PHONE_NUMBER is not set.');
      return false;
    }
  } catch (error) {
    console.error('Error sending verification SMS:', error);
    return false;
  }
};

export const sendOrderConfirmationNotifications = async ({ order, orderUrl = '' } = {}) => {
  if (!order) return { customerSent: false, adminSent: false };
  const results = { customerSent: false, adminSent: false };
  try {
    const itemsText = (order.items || [])
      .map(
        (it, i) =>
          `${i + 1}. ${it.productName} (${it.packageName}) — Base: ₹${Number(it.subtotalInr || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}, GST (${it.taxRatePercent || 0}%): ₹${Number(it.taxInr || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}, Total: ₹${Number(it.lineTotalInr || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      )
      .join('\n');

    const totalFormatted = `₹${Number(order.pricingSummary?.totalInr || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

    if (process.env.SMTP_PASSWORD && order.customer?.email) {
      await transporter.sendMail({
        from: process.env.SMTP_EMAIL || 'yashmalik015@gmail.com',
        to: order.customer.email,
        subject: `Order Confirmed (${order.orderCode}) — Assets Weber`,
        text: `Hello ${order.customer.name || 'Customer'},

Thank you for your verified purchase with Assets Weber!

Order Reference: ${order.orderCode}
Payment ID: ${order.razorpayPaymentId || 'Verified'}
Amount Paid: ${totalFormatted}

Items Purchased:
${itemsText}

${orderUrl ? `Track your order & receipt: ${orderUrl}\n\n` : ''}Our engineering team has queued your project onboarding and will reach out shortly via WhatsApp/Email (${order.customer.phone || order.customer.email}).

Best regards,
Assets Weber Engineering`,
      });
      results.customerSent = true;
    }

    if (process.env.SMTP_PASSWORD) {
      await transporter.sendMail({
        from: process.env.SMTP_EMAIL || 'yashmalik015@gmail.com',
        to: 'yashmalik015@gmail.com, assetsweber@assetsweber.com',
        subject: `New Verified Order: ${order.orderCode} (${totalFormatted})`,
        text: `New verified Razorpay product purchase received!

Order Code: ${order.orderCode}
Internal ID: ${order.id}
Razorpay Order ID: ${order.razorpayOrderId}
Razorpay Payment ID: ${order.razorpayPaymentId}
Amount Paid: ${totalFormatted}

Customer:
- Name: ${order.customer?.name}
- Email: ${order.customer?.email}
- Phone: ${order.customer?.phone}
- Company: ${order.customer?.company || 'N/A'}

Items:
${itemsText}

Requirements:
${order.requirements || 'None provided'}`,
      });
      results.adminSent = true;
    }

    if (twilioClient && process.env.TWILIO_WHATSAPP_NUMBER) {
      const waMessage = `*New Verified Order (${order.orderCode})!*\n\n*Amount:* ${totalFormatted}\n*Customer:* ${order.customer?.name} (${order.customer?.phone})\n*Items:* ${(order.items || []).map((it) => `${it.productName} [${it.packageName}]`).join(', ')}`;
      await twilioClient.messages.create({
        body: waMessage,
        from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`,
        to: 'whatsapp:+919416085060',
      });
    }
  } catch (err) {
    console.error('[Order Notification Error]:', err.message || err);
  }
  return results;
};
