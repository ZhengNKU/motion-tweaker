const glyphs = {
 undo:'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 6 6v2',redo:'M15 5l5 5-5 5m5-5H10a6 6 0 0 0-6 6v2',
 sliders:'M3 5h11m4 0h3M3 12h3m4 0h11M3 19h9m4 0h5M18 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M10 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M16 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 down:'m6 9 6 6 6-6',export:'M4 15v4a2 2 0 0 0 2 2h12c1.1 0 2-.9 2-2v-4M12 3v12M7 8l5-5 5 5',save:'M4 14v5l1 1h14l1-1v-5M12 3v12M7 10l5 5 5-5',
 layers:'m3 7 9-4.5L21 7l-9 4.5ZM3 12l9 4.5 9-4.5M3 17l9 4.5 9-4.5',
 list:'M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11',
 grid:'M3 4h7v6H3zm11 0h7v6h-7zM3 14h7v6H3zm11 0h7v6h-7z',
 monitor:'M4 4h16q1 0 1 1v11q0 1-1 1H4q-1 0-1-1V5q0-1 1-1ZM8 21h8m-4-4v4',
 keyboard:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M8 15h8',
 compare:'M12 2v20M8 5H5q-2 0-2 2v10q0 2 2 2h3M16 5h3q2 0 2 2v10q0 2-2 2h-3', split:'M8 8l-4 4 4 4m8-8 4 4-4 4',
 safe:'M8 3v18m8-18v18M3 8h18M3 16h18', expand:'M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5', shrink:'M8 3v6H2m14-6v6h6M8 21v-6H2m14 6v-6h6',
 repeat:'M17 2l4 4-4 4m4-4H8a5 5 0 0 0-5 5v1m4 10-4-4 4-4m-4 4h13a5 5 0 0 0 5-5v-1',
 prev:'M5 5v14M19 5 9 12l10 7z',next:'M19 5v14M5 5l10 7-10 7z',play:'M7 4c0-.74.57-1 1.15-.6l12.1 7.77c.66.42.66 1.24 0 1.66l-12.1 7.77c-.58.4-1.15.14-1.15-.6z',pause:'M6 5h3v14H6zM15 5h3v14h-3z',
 camera:'M8 7l2-3h4l2 3h4q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 sound:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 5q7 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
 tune:'M5 3v7m0 4v7m7-18v12m0 4v2m7-18v3m0 4v11M7 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M14 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 reset:'M3.5 11A8.5 8.5 0 1 1 5 17M3.5 5.5V11H9',time:'M3 5h18M5 10h10v3H5zm5 7h10v3H10zM7 3v4',
 magnet:'m5 10 7-7 3 3-7 7a2 2 0 1 0 3 3l7-7 3 3-7 7A6.36 6.36 0 1 1 5 10Zm4-4 3 3m3 3 3 3',
 marker:'M12 2v8m0 4v8M3 10v4m4-8v12m10-12v12m4-8v4',minus:'M5 12h14',plus:'M5 12h14M12 5v14',
 fit:'M3 5v14M21 5v14M6 12h12M9 9l-3 3 3 3m6-6 3 3-3 3',
 film:'M4 4h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1V5q0-1 1-1ZM7 4v16m10 0V4M3 9h4m-4 6h4m10-6h4m-4 6h4M7 12h10',
 wave:'M3 10v4m4-7v10m5-14v18m5-14v10m4-7v4',
 check:'M4 12l5 5L20 6',close:'M6 6l12 12M6 18 18 6',
 target:'M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 12h.01',
 folder:'M3 6q0-2 2-2h5l2 3h7q2 0 2 2v9q0 2-2 2H5q-2 0-2-2zM3 10h18',
 copy:'M9 9h12v12H9zM5 15H3V3h12v2',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.5'
};
function icon(name) {
 return '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="'+(['play','pause'].includes(name)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[name]+'"/></svg>';
}
