// 圖片集中管理。照片皆為 Pexels 替代圖，上線前換成 OneClass 自有素材。
import mark from '../assets/img/mark.png';
import markWhite from '../assets/img/mark-white.png';
import logo from '../assets/img/logo.png';
import logoWhite from '../assets/img/logo-white.png';
import lumi from '../assets/img/lumi.png';
import ryan from '../assets/img/ryan.png';
import victor from '../assets/img/victor.png';
import willow from '../assets/img/willow.png';
import lucy from '../assets/img/lucy.png';
import av1 from '../assets/img/av1.png';
import av3 from '../assets/img/av3.png';
import av4 from '../assets/img/av4.png';
import av5 from '../assets/img/av5.png';
import t1 from '../assets/img/t1.jpg';
import t2 from '../assets/img/t2.jpg';
import t3 from '../assets/img/t3.jpg';
import t4 from '../assets/img/t4.jpg';
import t5 from '../assets/img/t5.jpg';
import t6 from '../assets/img/t6.jpg';
import stuck from '../assets/img/m-stuck.jpg';
import seen from '../assets/img/m-seen.jpg';
import aha from '../assets/img/m-aha.jpg';
import solo from '../assets/img/m-solo.jpg';
import kidLaptop from '../assets/img/kid-laptop.jpg';
import momSofa from '../assets/img/mom-sofa.jpg';
import dadTablet from '../assets/img/dad-tablet.jpg';
import teenBoy from '../assets/img/teen-boy.jpg';
import teenGirl from '../assets/img/teen-girl.jpg';
import parentPhone from '../assets/img/parent-phone.jpg';

export const img = {
  mark, markWhite, logo, logoWhite, lumi, ryan, victor, willow, lucy, av1, av3, av4, av5,
  t1, t2, t3, t4, t5, t6, stuck, seen, aha, solo,
  kidLaptop, momSofa, dadTablet, teenBoy, teenGirl, parentPhone,
} as const;

export type ImgKey = keyof typeof img;
