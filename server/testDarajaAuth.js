const { getDarajaAccessToken } = require("./src/services/darajaAuthService");

const testAuth = async () => {
    try {
        const token = await getDarajaAccessToken();

        console.log("Authentication successful!");
        console.log("Token received:", Boolean(token));

    } catch (error) {
        console.error("Authentication failed:", error.message);
    }
};

testAuth();