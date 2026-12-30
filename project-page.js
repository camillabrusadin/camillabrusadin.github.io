// Prepare media in an inert template so originals are never requested.
function setGallery(gallery, html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  template.content.querySelectorAll('img, video').forEach((element, index) => {
    const original = decodeURIComponent(element.getAttribute('src') || '');
    if (element.tagName === 'IMG') {
      const variants = portfolioMedia[original];
      if (variants) {
        const largest = variants.at(-1);
        element.setAttribute('width', largest.width);
        element.setAttribute('height', largest.height);
        element.style.aspectRatio = `auto ${largest.width} / ${largest.height}`;
        element.setAttribute('srcset', variants.map(v => `${v.src.replaceAll(' ', '%20')} ${v.width}w`).join(', '));
        element.setAttribute('sizes', '(max-width: 640px) 100vw, 65vw');
        element.src = largest.src;
      }
      element.decoding = 'async';
      if (index === 0) {
        element.loading = 'eager';
        element.fetchPriority = 'high';
      }
    } else {
      const video = portfolioVideos[original];
      element.removeAttribute('src');
      element.dataset.src = video?.src || video || original;
      element.preload = 'none';
      if (video?.poster) element.poster = video.poster;
      if (video?.width && video?.height) element.style.aspectRatio = `${video.width} / ${video.height}`;
    }
  });
  gallery.replaceChildren(template.content);
  gallery.querySelectorAll('video[data-src]').forEach(video => videoObserver.observe(video));
}

const videoObserver = 'IntersectionObserver' in window
  ? new IntersectionObserver(entries => {
      entries.forEach(({target: video, isIntersecting}) => {
        if (isIntersecting) {
          if (!video.src) video.src = video.dataset.src;
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      });
    }, {rootMargin: '350px 0px'})
  : {observe(video) { video.src = video.dataset.src; }};

const params=new URLSearchParams(location.search);
const index=Math.min(portfolioProjects.length-1,Math.max(0,Math.trunc(Number(params.get('item'))||0)));
const from=params.get('from')==='grid'?'grid':'full';
const project=portfolioProjects[index];
if (portfolioGalleries[project.number]) {
  let mediaIndex = 0;
  const renderMedia = src => {
    const number = ++mediaIndex;
    const video = /\.(mov|mp4)$/i.test(src);
    const url = encodeURI(src);
    const label = `${project.title}, ${video ? 'video' : 'immagine'} ${number}`;
    return video
      ? `<video class="detail-image project-photo" src="${url}" aria-label="${label}" autoplay muted loop playsinline preload="none"></video>`
      : `<img class="detail-image project-photo" src="${url}" alt="${label}" loading="lazy">`;
  };
  const html = portfolioGalleries[project.number].map(item => {
    if (typeof item === 'string') return renderMedia(item);
    return `<div class="detail-image-row detail-image-row--${item.row}">${item.items.map(renderMedia).join('')}</div>`;
  }).join('');
  const gallery = document.querySelector('.detail-gallery');
  setGallery(gallery, html);
  if (project.number === '009.') {
    const reference = gallery.querySelectorAll('.project-photo')[3];
    const rowImages = gallery.querySelectorAll('.detail-image-row--same-height .project-photo');
    const matchHeight = () => {
      const height = reference.getBoundingClientRect().height;
      if (height > 0) rowImages.forEach(image => image.style.height = `${height}px`);
    };
    if ('ResizeObserver' in window) new ResizeObserver(matchHeight).observe(reference);
    reference.addEventListener('load', matchHeight, {once: true});
    window.addEventListener('resize', matchHeight, {passive: true});
    requestAnimationFrame(matchHeight);
  }
}
if(project.number==='012.'){
  const gallery=document.querySelector('.detail-gallery');
  gallery.classList.add('detail-gallery--border-memory');
  const media=[
    ['1.jpg','image',2008/2835],
    ['3.jpg','image',2008/2835],
    ['4.png','image',470/2835],
    ['5.jpg','image',2008/2835],
    ['6.mov','video',16/9],
    ['7.jpg','image',4173/2873],
    ['Frame 24.jpg','image',4173/2873],
    ['Frame 25.jpeg','image',4173/2873],
    ['Frame 28.jpeg','image',4173/2873],
    ['Frame 48.jpeg','image',4173/2873],
    ['Frame 49.jpeg','image',4173/2873],
    ['Frame 50.jpeg','image',4173/2873],
    ['Frame 51.jpeg','image',4173/2873],
    ['Frame 57.jpeg','image',4173/2873],
    ['Frame 64.jpg','image',4173/2873],
    ['Frame 65.jpg','image',4173/2873],
    ['Frame 67.jpg','image',4173/2873],
    ['frame 100.png','image',1596/1080]
  ];
  const renderMedia=([file,kind,aspect],index)=>{
    const src=`images/012/GALLERY/${encodeURIComponent(file)}`;
    return kind==='video'
      ? `<video class="detail-image project-photo" src="${src}" aria-label="Border Memory, video ${index+1}" data-gallery-index="${index+1}" data-aspect="${aspect}" autoplay muted loop playsinline preload="metadata"></video>`
      : `<img class="detail-image project-photo" src="${src}" alt="Border Memory, image ${index+1}" data-gallery-index="${index+1}" data-aspect="${aspect}" loading="lazy">`;
  };
  setGallery(gallery, `<div class="detail-image-row detail-image-row--triple">${media.slice(0,4).map((item,index)=>renderMedia(item,index===0?0:index+1)).join('')}</div>`
    + media.slice(4).map((item,index)=>`<div class="detail-image-row detail-image-row--single">${renderMedia(item,index+5)}</div>`).join(''));
  const referenceImage=gallery.querySelector('[data-gallery-index="7"]');
  const matchRowHeights=()=>{
    const height=referenceImage.getBoundingClientRect().height;
    if(height>0){
      gallery.style.setProperty('--border-memory-media-height',`${height}px`);
      gallery.querySelectorAll('.detail-image-row--triple .project-photo').forEach(item=>{
        item.style.width=`${Number(item.dataset.aspect)*height}px`;
      });
    }
  };
  if('ResizeObserver' in window) new ResizeObserver(matchRowHeights).observe(referenceImage);
  referenceImage.addEventListener('load',matchRowHeights,{once:true});
  window.addEventListener('resize',matchRowHeights,{passive:true});
  requestAnimationFrame(matchRowHeights);
}
document.title=`${project.title} — Camilla Brusadin`;
document.querySelector('.detail-number').textContent=project.number;
document.querySelector('.detail-title').textContent=project.title;
document.querySelector('.detail-type').textContent=project.type;
document.querySelector('.detail-client').textContent=project.client;
document.querySelector('.detail-year').textContent=project.year;
const descriptionCopy=document.querySelector('.detail-description-copy');
const descriptionText=project.description||'';
const descriptionParagraphs=project.number==='012.'
  ? descriptionText.split(/(?=This asymmetry hinders)/)
  : [descriptionText];
descriptionCopy.replaceChildren(...descriptionParagraphs.map(text=>{
  const paragraph=document.createElement('p');
  paragraph.textContent=text.trim();
  return paragraph;
}));

const metadata=project;
const projectCategories=document.createElement('dl');
projectCategories.className='detail-project-categories';
[['Context','context'],['Author(s)','authors'],['Specifications','specifications']].forEach(([label,key])=>{
  const row=document.createElement('div');
  const term=document.createElement('dt');
  const value=document.createElement('dd');
  term.textContent=label;
  value.textContent=metadata[key]||'—';
  row.append(term,value);
  projectCategories.append(row);
});
document.querySelector('.detail-description').append(projectCategories);

const homeUrl=`index.html?view=${from}#home`;
document.querySelector('.wordmark').href=homeUrl;
const close=document.querySelector('.project-close');
close.href=homeUrl;
close.addEventListener('click',event=>{
  if(document.referrer.includes('index.html')){
    event.preventDefault();
    history.back();
  }
});
