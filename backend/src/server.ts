import "dotenv/config";
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import routes from './routes/index'; // Use index.ts in routes folder

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api', routes);

app.get('/', (_req, res) => {
  res.send('Secure API Key Manager Backend is running.');
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
