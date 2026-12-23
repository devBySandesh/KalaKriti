import serverlessExpress from '@codegenie/serverless-express';
import app from '../server.ts';

export const handler = serverlessExpress({ app });
