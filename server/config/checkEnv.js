// Checks the settings in .env when the server starts, so a mistake is explained
// in plain words instead of causing a confusing error later.
export const checkEnv = () => {
  const problems = [];

  if (!process.env.MONGO_URI) {
    problems.push('MONGO_URI is missing. Put your MongoDB connection string in server/.env');
  }
  if (!process.env.JWT_SECRET) {
    problems.push('JWT_SECRET is missing. Put a long random text in server/.env');
  }

  if (problems.length > 0) {
    console.error('\n❌ The server cannot start:');
    problems.forEach((problem) => console.error(`   - ${problem}`));
    console.error('   (On Render, add these under Environment.)\n');
    process.exit(1);
  }

  const warnings = [];
  const production = process.env.NODE_ENV === 'production';

  if (production && process.env.JWT_SECRET.length < 32) {
    warnings.push('JWT_SECRET is short. Use at least 32 random characters.');
  }
  if (production && !process.env.CLIENT_URL) {
    warnings.push('CLIENT_URL is not set. Set it to your Vercel address, or the website will be blocked (CORS).');
  }
  if (!process.env.GEMINI_API_KEY) {
    warnings.push('GEMINI_API_KEY is not set. Everything works except the AI Assistant.');
  }

  warnings.forEach((warning) => console.warn(`⚠️  ${warning}`));
};
