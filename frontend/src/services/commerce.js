import {protectedGet} from './auth';
export const myOrders=()=>protectedGet('store/mine');
