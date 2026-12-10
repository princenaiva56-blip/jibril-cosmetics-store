const { getDarajaAccessToken, generateTimestamp, generateStkPassword } = require("./darajaAuthService");

require("dotenv").config();

//STK Push Function
const initiateStkPush = async (order, phoneNumber) => {

    //Read configuration
    const shortcode = process.env.DARAJA_SHORTCODE;
    const callbackUrl = process.env.DARAJA_CALLBACK_URL;

    //Validate input
    if (!order || !order.id || !order.total_amount || !phoneNumber) {
    throw new Error("Order details or phone number are missing.");
    }

    if (!shortcode || !callbackUrl) {
        throw new Error("Daraja configuration is incomplete.");
    }

    //Generate authentication data
    const accessToken = await getDarajaAccessToken();

    const timestamp = generateTimestamp();

    const password = generateStkPassword(timestamp);

    //Prepare the payment amount
    const amount = Math.round(Number(order.total_amount));

    //format the phone number
    const phone = phoneNumber.replace(/\D/g, "");

    const formattedPhone = phone.startsWith("0")
        ? `254${phone.slice(1)}`
        : phone;

    //Request body
    const requestBody = {
    BusinessShortCode: shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: "CustomerBuyGoodsOnline",
    Amount: amount,
    PartyA: formattedPhone,
    PartyB: shortcode,
    PhoneNumber: formattedPhone,
    CallBackURL: callbackUrl,
    AccountReference: `ORDER-${order.id}`,
    TransactionDesc: `Payment for order ${order.id}`
};
}