const paths={
 mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6',
 micOff:'M3 3l18 18M9 5a3 3 0 0 1 6 0v6M9 9v2a3 3 0 0 0 4.8 2.4M5 10v1a7 7 0 0 0 11.8 5.1M19 10v1q0 1-.4 2M12 18v4M9 22h6',
 settings:'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h3m4 0h11M10 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0m8 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0m-8 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 team:'M14 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a4 4 0 1 0-8 0 4 4 0 0 0 8 0m4-4a4 4 0 0 1 0 8m1 3a5 5 0 0 1 5 5v2',
 jet:'m2 21 8-2 2-4 2 4 8 2-10-19zM12 15V9',
 swords:'M3 3l4 1 11 11-3 3L4 7zM14 20l6-6m-3 3 4 4M14 7l3-3 4-1-1 4-3 3M4 14l6 6m-7 1 7-7',
 cup:'M7 3h10v6q0 6-5 6T7 9zM7 5H3q0 6 5 6m9-6h4q0 6-5 6m-4 4v5m-4 1h8',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 audio:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
 play:'M6 3l14 9-14 9z',map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15',
 lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2zM7 10V7a5 5 0 0 1 10 0v3m-5 5v2',
 check:'M4 13l5 5L20 6',close:'M5 5l14 14M19 5 5 19',code:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
 gem:'M12 2l9 8-9 12-9-12zM3 10h18M12 2l-4 8 4 12 4-12z',
 shield:'M12 2L3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6',
 hint:'M9 17q0-2-2-4a7 7 0 1 1 10 0q-2 2-2 4zm1 4h4',
 user:'M8 8a4 4 0 1 1 8 0 4 4 0 1 1-8 0M4 21q0-7 8-7t8 7',
 exit:'M10 3H4v18h6m4-14 5 5-5 5m-5-5h10',
 cam:'M3 5h12v14H3zM15 10l6-4v12l-6-4',
 clock:'M12 3a9 9 0 1 1-9 9 9 9 0 0 1 9-9m0 4v5l3 2',
 reload:'M20 11a8 8 0 1 0-2 6m2-12v6h-6',
 share:'M8 11l8-5M8 13l8 5M2 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0M15 5a3 3 0 1 0 6 0 3 3 0 0 0-6 0M15 19a3 3 0 1 0 6 0 3 3 0 0 0-6 0'
}
export function icon(k,size=20){return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'}
export function medal(i,active,done){
return `<svg class="ring" viewBox="0 0 112 112" aria-hidden="true">
<defs><linearGradient id="rim${i}" x2="0" y2="1"><stop stop-color="${active?'#e0ffff':done?'#9dfff3':'#72829f'}"/><stop offset=".53" stop-color="${active?'#3fe5ff':done?'#30b59e':'#3f506c'}"/><stop offset="1" stop-color="${active?'#1086ff':done?'#168a86':'#27344c'}"/></linearGradient></defs>
<g fill="none" stroke="url(#rim${i})"><path d="M56 2 102 29V83L56 110 10 83V29Z" stroke-opacity=".48"/>
<path stroke-width="3" d="M56 9 96 32V80L56 103 16 80V32Z" fill="${active?'#073b60':done?'#063835':'#172335'}"/>
<path d="M56 16 90 36V76L56 96 22 76V36Z" fill="${active?'#09457b':done?'#065359':'#101929'}"/>
<path fill="url(#rim${i})" stroke="none" d="M56 0l7 5-7 5-7-5zm0 102 7 5-7 5-7-5zM4 45l7 8v6l-7 8zm104 0-7 8v6l7 8z"/></g></svg>`
}
