import {dictionary as english} from '../locales/en.js?v=4';
export const languages='en hu de fr es it pt nl pl cs sk ro bg el tr uk ru ar he hi bn ur zh ja ko vi th id ms fa sv da no fi hr sr ca'.split(' ');
let dictionary=english;
export let currentLanguage='en';
export const t=key=>dictionary[key]??english[key]??key;
export function resolveLanguage(preferences){for(const pref of preferences){const code=pref.toLowerCase().split('-')[0];if(languages.includes(code))return code}return 'en'}
export async function setLanguage(choice,preferences=navigator.languages){const code=choice==='auto'?resolveLanguage(preferences):languages.includes(choice)?choice:'en';try{dictionary=(await import(`../locales/${code}.js?v=4`)).dictionary}catch{dictionary=english;currentLanguage='en';return 'en'}currentLanguage=code;return code}
