const database = require("./database");

async function main() {
    const user_id = await database.SignUp("test_user", "test_password");

    console.log("Created user ID:", user_id);
    process.exit(0);
}

main().catch(console.error);