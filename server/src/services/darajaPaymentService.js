
const {
    getDarajaAccessToken,
    generateTimestamp,
    generateStkPassword
} = require("./darajaAuthService");

require("dotenv").config();

const initiateStkPush = async (order, phoneNumber) => {
    const shortcode = process.env.DARAJA_SHORTCODE;
    const callbackUrl = process.env.DARAJA_CALLBACK_URL;
    const baseUrl = process.env.DARAJA_BASE_URL;

    // Validate order
    if (!order || !order.id || !order.total_amount || !phoneNumber) {
        throw new Error("Order details or phone number are missing.");
    }

    if (!shortcode || !callbackUrl || !baseUrl) {
        throw new Error("Daraja configuration is incomplete.");
    }

    // Validate and format amount
    const amount = Math.round(Number(order.total_amount));

    if (!Number.isSafeInteger(amount) || amount < 1) {
        throw new Error("Invalid payment amount.");
    }

    // Format phone number
    let phone = String(phoneNumber).replace(/\D/g, "");
    
    if (phone.startsWith("0")) {
        phone = `254${phone.slice(1)}`;
    } else if (phone.length === 9) {
        phone = `254${phone}`;
    }

    if (!/^254[71]\d{8}$/.test(phone)) {
        throw new Error("Invalid Kenyan phone number.");
    }

    // Generate authentication data
    const accessToken = await getDarajaAccessToken();
    const timestamp = generateTimestamp();
    const password = generateStkPassword(timestamp);

    // Prepare Sandbox STK request
    const requestBody = {
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: "CustomerPayBillOnline",
        Amount: amount,
        PartyA: phone,
        PartyB: shortcode,
        PhoneNumber: phone,
        CallBackURL: callbackUrl,
        AccountReference: `ORDER-${order.id}`,
        TransactionDesc: `Order ${order.id}`
    };

    // Send request to Safaricom
    const response = await fetch(
        `${baseUrl.replace(/\/$/, "")}/mpesa/stkpush/v1/processrequest`,
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(requestBody)
        }
    );

    const data = await response.json().catch(() => ({}));

    // Check Safaricom response
    if (
        !response.ok ||
        data.ResponseCode !== "0" ||
        !data.CheckoutRequestID
    ) {
        throw new Error(
            data.errorMessage ||
            data.ResponseDescription ||
            "STK Push request failed."
        );
    }

    // Return identifiers for payment tracking
    return {
        merchantRequestId: data.MerchantRequestID,
        checkoutRequestId: data.CheckoutRequestID,
        responseDescription: data.ResponseDescription,
        customerMessage: data.CustomerMessage
    };
};

module.exports = { initiateStkPush };
