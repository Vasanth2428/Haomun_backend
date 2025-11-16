require('dotenv').config();
const app = require('./src/app');
const { PORT } = require('./src/config/env');

app.listen(PORT, () => {
  console.log(`HaoMun Backend running on port ${PORT}`);
});