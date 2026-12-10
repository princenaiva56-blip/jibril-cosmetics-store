
const { restoreOrderStock } = require("./services/orderStockService");

const testRestoration = async () => {
    try {
        const result = await restoreOrderStock(6);
        console.log("Restoration result:", result);
    } catch (error) {
        console.error("Restoration failed:", error.message);
    }

    process.exit(0);
};

testRestoration();
