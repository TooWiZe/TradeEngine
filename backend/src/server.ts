import { app } from './app.js';
import { assertSafeStartup, serverConfig } from './config/engineConfig.js';

assertSafeStartup();

app.listen(serverConfig.port, serverConfig.host, () => {
  console.log(
    `Simulation-only backend listening at http://${serverConfig.host}:${serverConfig.port}`
  );
});
