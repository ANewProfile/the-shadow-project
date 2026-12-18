'use strict';
const { openDb, makeStore } = require('./src/db');
const { createApp } = require('./src/app');

const port = Number(process.env.PORT) || 3000;
const app = createApp(makeStore(openDb()));
app.listen(port, () => console.log(`The SHADOW Project is open at http://localhost:${port}`));
