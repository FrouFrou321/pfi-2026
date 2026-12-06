import crypto from 'node:crypto';

async function generateJwtSecret() {
    return crypto.randomBytes(32).toString('hex');
}

const secret = await generateJwtSecret();

console.log(secret);
