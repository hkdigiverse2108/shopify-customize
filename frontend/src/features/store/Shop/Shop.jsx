import {useEffect} from 'react';
import {connectStore} from '../../../services/storefront';
import css from './catalog.css?raw';
import styles from './Shop.module.css';

export function Shop(){
  useEffect(()=>connectStore(document,css,{standalone:true}),[]);
  const detail=location.pathname.split('/')[2];
  return <main className={styles.shop}>
    <header><a href="/shop">Shop</a><a href="/shop/cart">Cart</a><a href="/">My account</a></header>
    <section data-store={['cart','checkout'].includes(detail)?detail:detail?'detail':'list'}>Loading products…</section>
  </main>;
}
