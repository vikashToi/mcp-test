import 'dotenv/config';
import { createApp } from './app.js';
import { getEnv } from './config/env.js';

const env = getEnv();
const app = createApp(env);

app.listen(env.PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`GitHub automation assistant listening on port ${env.PORT}`);
});
