//Import env variable
require("dotenv").config();

//Declare the tocken cache
let cachedToken = null;
let tokenExpiresAt = 0;

const getDarajaAccessToken = async () => {
    const consumerKey = process.env.DARAJA_CONSUMER_KEY;
    const consumerSecret = process.env.DARAJA_CONSUMER_SECRET;
    const baseUrl = process.env.DARAJA_BASE_URL;

    //Validate credentials
    if (!consumerKey || !consumerSecret || !baseUrl) {
    throw new Error("Daraja environment variables are missing.");
}

    //Check for an existing token
    if (cachedToken && Date.now() < tokenExpiresAt){
        return cachedToken;
    }

    //Encode the credentials
    const credentials = Buffer
    .from(`${consumerKey}:${consumerSecret}`)
    .toString("base64");

    //Send an OAuth request to Saf
    const response = await fetch(
    `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
    {
        method: "GET",
        headers: {
            Authorization: `Basic ${credentials}`
        }
    }
);

    //Read the response
    const data = await response.json();

    if (!response.ok || !data.access_token) {
    throw new Error(
        data.error_description || "Daraja authentication failed."
    );
}

    //Cache the token
    cachedToken = data.access_token;

    const expiresIn = Number(data.expires_in || 3600);

    tokenExpiresAt = Date.now() + Math.max(expiresIn - 60, 0) * 1000;
    
    return cachedToken;
};


//Generate Timestamp
const generateTimestamp = () => {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Nairobi",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"
    }).formatToParts(new Date());

    const values = {};

    parts.forEach(part => {
        values[part.type] = part.value;
    });

    return (
        values.year +
        values.month +
        values.day +
        values.hour +
        values.minute +
        values.second
    );
};

//Generate the password
const generateStkPassword = (timestamp) => {
    const shortcode = process.env.DARAJA_SHORTCODE;
    const passkey = process.env.DARAJA_PASSKEY;

    if (!shortcode || !passkey) {
    throw new Error("Daraja shortcode or passkey is missing.");
}

    return Buffer
        .from(`${shortcode}${passkey}${timestamp}`)
        .toString("base64");
};


module.exports = { getDarajaAccessToken, generateTimestamp, generateStkPassword };
