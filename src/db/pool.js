import mysql from 'mysql2/promise';
import { getConnectionOptions } from './config.js';

const pool = mysql.createPool(getConnectionOptions());

export default pool;
