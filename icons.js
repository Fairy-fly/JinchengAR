const paths={
 bed:'M3 5v15m18 0v-8q0-3-3-3h-7v7M3 9h5v7M3 16h18',
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 8 0 0 1 16 0',
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M16 8l-2 6-6 2 2-6z',
 speaker:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
 pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 close:'M6 6l12 12M18 6 6 18',back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 map:'M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2zM9 3v16m6-14v16',
 class:'M2 8l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6m4-3v7',
 food:'M3 11a9 9 0 0 0 18 0zM9 21h6M9 8 15 2M14 8l7-4',
 box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5v4',
 card:'M2 5h20v14H2zM2 10h20M6 15h4',
 star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
 dots:'M4 12h1m6 0h1m6 0h1',swap:'M4 8h16l-4-4M20 16H4l4 4',
 target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v5m0 10v5M2 12h5m10 0h5'}
export const icon=k=>`<svg aria-hidden="true" class="i" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`
