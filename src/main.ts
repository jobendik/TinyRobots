import './styles/main.css';
import { GameRuntime } from './game/runtime';

const root = document.getElementById('app');
if (!root) throw new Error('Tiny Robots: #app root element not found');

new GameRuntime(root);
