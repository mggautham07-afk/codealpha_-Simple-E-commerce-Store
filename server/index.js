import { app } from './app.js';

const port = process.env.PORT || 3000;

app.listen(port, (err) => {
  if (err) {
    console.error(err.code === 'EADDRINUSE'
      ? `Port ${port} is already in use. Close the other program or set a different PORT.`
      : err);
    process.exit(1);
  }
  console.log(`Store running at http://localhost:${port}`);
});
