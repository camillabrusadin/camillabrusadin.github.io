const track = document.querySelector('.track');
const gallery = document.querySelector('.gallery');
const counter = document.querySelector('.project-count');
const progress = document.querySelector('.progress span');
const cue = document.querySelector('.cursor-cue');
const gridList = document.querySelector('.grid-list');
const gridPreview = document.querySelector('.grid-preview');
const projects = portfolioProjects;
let current = 0;
let snapAfterTransition = null;
let suppressClickUntil = 0;

function coverUrl(project, preview = false) {
  const variants = portfolioMedia[project.cover];
  if (!variants) return project.cover;
  const target = preview ? 600 : Math.min(1920, window.innerWidth * (window.devicePixelRatio || 1));
  return (variants.find(variant => variant.width >= target) || variants.at(-1)).src;
}

function makeSlide(project, index, clone = false) {
  const slide = document.createElement('article');
  slide.className = 'project';
  Object.assign(slide.dataset, {
    number: project.number, title: project.title, type: project.type,
    client: project.client, year: project.year, index: String(index)
  });
  if (clone) {
    slide.classList.add('project-clone');
    slide.setAttribute('aria-hidden', 'true');
    slide.inert = true;
  } else {
    slide.tabIndex = 0;
    slide.setAttribute('role', 'link');
    slide.setAttribute('aria-label', `Apri progetto ${project.title}`);
    const open = () => {
      if (Date.now() >= suppressClickUntil) location.href = `project.html?item=${index}&from=full`;
    };
    slide.addEventListener('click', open);
    slide.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });
  }
  const artwork = document.createElement('div');
  artwork.className = `artwork project-cover ${project.artwork || ''}`;
  if (project.number === '005.') artwork.classList.add('project-cover-005');
  artwork.setAttribute('role', 'img');
  artwork.setAttribute('aria-label', project.title);
  slide.append(artwork);
  return slide;
}

// Three sets allow the gallery to wrap smoothly without loading every cover.
for (let set = 0; set < 3; set++) {
  projects.forEach((project, index) => track.append(makeSlide(project, index, set !== 1)));
}

function loadNearby(physicalIndex) {
  [...track.children].forEach((slide, index) => {
    const artwork = slide.querySelector('.artwork');
    if (Math.abs(index - physicalIndex) <= 1) {
      artwork.style.backgroundImage = `url(${JSON.stringify(coverUrl(projects[Number(slide.dataset.index)]))})`;
    } else {
      artwork.style.removeProperty('background-image');
    }
  });
}

function centeredOffset(slide) {
  return slide.offsetLeft - (gallery.clientWidth - slide.offsetWidth) / 2;
}

function snapTo(index) {
  const slide = track.children[index];
  track.style.transition = 'none';
  track.style.transform = `translate3d(${-centeredOffset(slide)}px,0,0)`;
  void track.offsetHeight;
  track.style.transition = '';
  loadNearby(index);
}

track.addEventListener('transitionend', event => {
  if (event.target !== track || event.propertyName !== 'transform' || snapAfterTransition === null) return;
  snapTo(snapAfterTransition);
  snapAfterTransition = null;
});

function showProject(index, direction = 0) {
  if (snapAfterTransition !== null) {
    snapTo(snapAfterTransition);
    snapAfterTransition = null;
  }
  const previous = current;
  current = (index + projects.length) % projects.length;
  let physicalIndex = projects.length + current;
  snapAfterTransition = null;
  if (direction > 0 && previous === projects.length - 1 && current === 0) {
    physicalIndex = projects.length * 2;
    snapAfterTransition = projects.length;
  } else if (direction < 0 && previous === 0 && current === projects.length - 1) {
    physicalIndex = projects.length - 1;
    snapAfterTransition = projects.length * 2 - 1;
  }
  loadNearby(physicalIndex);
  track.style.transform = `translate3d(${-centeredOffset(track.children[physicalIndex])}px,0,0)`;
  [...track.children].forEach(slide => {
    if (slide.classList.contains('project-clone')) return;
    const active = Number(slide.dataset.index) === current;
    slide.tabIndex = active ? 0 : -1;
    slide.setAttribute('aria-hidden', String(!active));
  });
  const project = projects[current];
  const number = document.createElement('span');
  const title = document.createElement('span');
  number.textContent = project.number;
  title.textContent = project.title;
  counter.replaceChildren(number, title);
  counter.href = `project.html?item=${current}&from=full`;
  progress.style.width = `${100 / projects.length}%`;
  progress.style.transform = `translateX(${current * 100}%)`;
  if (snapAfterTransition !== null && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    snapTo(snapAfterTransition);
    snapAfterTransition = null;
  }
}

function setView(view) {
  document.body.dataset.view = view;
  document.querySelectorAll('[data-view-link]').forEach(link => {
    const active = link.dataset.viewLink === view;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function hidePreview() {
  gridList.classList.remove('has-hover');
  gridList.querySelectorAll('.is-hovered').forEach(row => row.classList.remove('is-hovered'));
  gridPreview.replaceChildren();
  gridPreview.setAttribute('aria-hidden', 'true');
}

projects.forEach((project, index) => {
  const row = document.createElement('a');
  row.className = 'project-row';
  row.href = `project.html?item=${index}&from=grid`;
  const identity = document.createElement('span');
  identity.className = 'row-identity';
  for (const [className, value] of [['row-number', project.number], ['row-title', project.title]]) {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = value;
    identity.append(span);
  }
  row.append(identity);
  for (const [className, value] of [['row-type', project.type], ['row-client', project.client], ['row-year', project.year]]) {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = value;
    row.append(span);
  }
  const showPreview = () => {
    hidePreview();
    gridList.classList.add('has-hover');
    row.classList.add('is-hovered');
    const visual = document.createElement('div');
    visual.className = 'preview-visual';
    const number = document.createElement('span');
    number.className = 'preview-number';
    number.textContent = project.number;
    const artwork = document.createElement('div');
    artwork.className = 'artwork project-cover';
    if (project.number === '005.') artwork.classList.add('project-cover-005');
    artwork.style.backgroundImage = `url(${JSON.stringify(coverUrl(project, true))})`;
    const variants = portfolioMedia[project.cover];
    if (variants) artwork.style.aspectRatio = `${variants[0].width} / ${variants[0].height}`;
    visual.append(number, artwork);
    const data = document.createElement('div');
    data.className = 'preview-data';
    data.textContent = [project.title, project.type, project.client, project.year].filter(Boolean).join(', ');
    gridPreview.append(visual, data);
    gridPreview.setAttribute('aria-hidden', 'false');
  };
  row.addEventListener('mouseenter', showPreview);
  row.addEventListener('focus', showPreview);
  row.addEventListener('mouseleave', hidePreview);
  row.addEventListener('blur', hidePreview);
  gridList.append(row);
});

const requestedView = new URLSearchParams(location.search).get('view');
setView(requestedView === 'grid' ? 'grid' : 'full');
document.querySelector('.hit-left').addEventListener('click', () => {
  if (Date.now() >= suppressClickUntil) showProject(current - 1, -1);
});
document.querySelector('.hit-right').addEventListener('click', () => {
  if (Date.now() >= suppressClickUntil) showProject(current + 1, 1);
});
gallery.addEventListener('mousemove', event => {
  cue.style.left = `${event.clientX}px`;
  cue.style.top = `${event.clientY}px`;
  cue.textContent = event.clientX < window.innerWidth / 2 ? 'PREVIOUS' : 'NEXT';
});
gallery.addEventListener('mouseleave', () => cue.style.opacity = '0');
gallery.addEventListener('mouseenter', () => cue.style.opacity = '1');
document.addEventListener('keydown', event => {
  if (document.body.dataset.view !== 'full') return;
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    showProject(current + direction, direction);
  }
});
let touchStart = 0;
gallery.addEventListener('touchstart', event => touchStart = event.changedTouches[0].clientX, {passive: true});
gallery.addEventListener('touchend', event => {
  const distance = event.changedTouches[0].clientX - touchStart;
  if (Math.abs(distance) > 40) {
    const direction = distance < 0 ? 1 : -1;
    showProject(current + direction, direction);
    suppressClickUntil = Date.now() + 700;
  }
}, {passive: true});
window.addEventListener('resize', () => {
  snapAfterTransition = null;
  if (document.body.dataset.view === 'full') snapTo(projects.length + current);
});
showProject(0);
