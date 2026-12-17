// Version the directory when replacing immutable Pages assets. Keep HTML and
// React candidates identical so a preload is reused at every pixel density.
export const featured = [
  ['fashion-editorial', { en: 'Fashion editorial with three models', zhCN: '三位模特的时尚大片' }, 1536, 900],
  ['synth-era', { en: 'SYNTH ERA fashion jacket website', zhCN: 'SYNTH ERA 夹克网站设计' }, 1536, 1010],
  ['nite-riot', { en: 'NITE RIOT editorial website', zhCN: 'NITE RIOT 编辑风格网站设计' }, 2356, 1310],
].map(([name, label, width, height]) => {
  const path = '/assets/welcome-v1/' + name;
  return {
    name, label, width, height,
    src: path + '-960.webp',
    srcSet: [480, 640, 960, width].map(w =>
      path + (w === width ? '' : '-' + w) + '.webp ' + w + 'w'
    ).join(', '),
    sizes: '(max-width: 850px) min(62vw, 312px), min(32vw, 574px)',
  };
});
