'use strict';
(() => {
  // This is a LOCAL CONTENT EDITOR, not an online admin backend.
  // Chrome/Edge File System Access saves to the user-selected website folder.
  const $=s=>document.querySelector(s);
  const list=$('#project-list'), form=$('#project-form'), status=$('#folder-status'), msg=$('#form-message');
  const ids={cover:$('#cover-file'),gallery:$('#gallery-files'),video:$('#video-file')};
  let siteHandle=null;let projects=[];let currentId=null;
  const slugify=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70)||'project';
  const uuid=()=>crypto.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
  const f=(key)=>form.elements.namedItem(key);
  const say=(text,error=false)=>{msg.textContent=text;msg.className=error?'error':'success';};
  const setFolderStatus=(text,ready=false)=>{status.textContent=text;status.classList.toggle('ready',ready);};
  const current=()=>projects.find(p=>p.id===currentId);

  const showList=()=>{
    list.replaceChildren();$('#total').textContent=String(projects.length);
    if(!projects.length){const e=document.createElement('p');e.className='empty-note';e.textContent='No projects yet. Click + New and publish your first case study.';list.append(e);return;}
    projects.forEach(p=>{
      const b=document.createElement('button');b.type='button';b.className=p.id===currentId?'active':'';
      const title=document.createElement('strong');title.textContent=p.title||'Untitled';
      const sub=document.createElement('span');sub.textContent=`${p.category} · ${p.visible===false?'Hidden':'Visible'}${p.featured?' · Featured':''}`;
      b.append(title,sub);b.addEventListener('click',()=>edit(p.id));list.append(b);
    });
  };
  const resetMedia=()=>{
    Object.values(ids).forEach(input=>input.value='');$('#clear-gallery').checked=false;
    $('#image-previews').replaceChildren();
  };
  const newProject=()=>{
    currentId=null;form.reset();f('featured').checked=true;f('visible').checked=true;
    resetMedia();$('#editor-title').textContent='New project';
    $('#existing-cover').textContent='';$('#existing-gallery').textContent='';$('#existing-video').textContent='';
    $('#remove-project').disabled=true;say('Add a real project and choose the website folder to save it.');showList();
    $('#title').focus();
  };
  const edit=id=>{
    const p=projects.find(x=>x.id===id);if(!p)return;
    currentId=id;form.reset();resetMedia();
    for(const field of ['title','category','year','role','summary','brief','direction','deliverables','videoUrl']){
      const input=f(field);if(input)input.value=p[field]||'';
    }
    f('featured').checked=!!p.featured;f('visible').checked=p.visible!==false;
    $('#editor-title').textContent=p.title;
    $('#existing-cover').textContent=p.cover?`Current file: ${p.cover}`:'No cover image yet';
    $('#existing-gallery').textContent=`${p.gallery?.length||0} saved gallery images`;
    $('#existing-video').textContent=p.videoFile?`Current file: ${p.videoFile}`:'No local video';
    $('#remove-project').disabled=false;say('Editing a project. Uploading a new cover or video will replace the reference to the old one.');showList();
  };
  const refreshPreviews=()=>{
    const wrap=$('#image-previews');wrap.replaceChildren();
    const files=[...ids.cover.files,...ids.gallery.files].slice(0,12);
    files.forEach(file=>{const img=new Image();const url=URL.createObjectURL(file);img.src=url;img.alt=file.name;img.onload=()=>URL.revokeObjectURL(url);wrap.append(img);});
  };
  ids.cover.addEventListener('change',refreshPreviews);ids.gallery.addEventListener('change',refreshPreviews);
  $('#new-project').addEventListener('click',newProject);

  async function dirFileRead(dir,name){
    const h=await dir.getFileHandle(name);const file=await h.getFile();return file.text();
  }
  async function getDataHandle(root,create=true){
    const data=await root.getDirectoryHandle('data',{create});return data.getFileHandle('projects.json',{create});
  }
  async function writeFile(dir,name,contents){
    const h=await dir.getFileHandle(name,{create:true});const stream=await h.createWritable();
    await stream.write(contents);await stream.close();
  }
  $('#choose-folder').addEventListener('click',async()=>{
    if(!window.showDirectoryPicker){setFolderStatus('Folder editing requires a current Chrome or Edge browser on localhost/HTTPS. See README for manual JSON publishing.');return;}
    try{
      const root=await window.showDirectoryPicker({mode:'readwrite',id:'rareform-studio'});
      await root.getFileHandle('index.html'); // confirm correct directory, rather than creating a new arbitrary folder
      const text=await dirFileRead(await root.getDirectoryHandle('data'),'projects.json');
      const data=JSON.parse(text);if(!Array.isArray(data.projects))throw Error('Invalid projects.json format');
      siteHandle=root;projects=data.projects;
      setFolderStatus(`Connected to "${root.name}". Save will update data/projects.json and assets/work/ in this folder.`,true);
      currentId=null;newProject();say('Website folder opened. Select an existing project to edit or create a new one.');
    }catch(error){
      if(error.name==='AbortError')return;
      setFolderStatus('Could not open the website folder: '+error.message+'. Choose the folder containing index.html and data/projects.json.');
    }
  });
  const allowedImage=new Set(['image/jpeg','image/png','image/webp','image/avif']);
  const allowedVideo=new Set(['video/mp4','video/webm']);
  const mediaName=(file)=>{
    let ext=(file.name.split('.').pop()||'').toLowerCase();
    ext=ext.replace(/[^a-z0-9]/g,'');
    const base=slugify(file.name.replace(/\.[^.]+$/,''));
    return `${base}-${uuid().slice(0,8)}.${ext}`;
  };
  async function saveMedia(file,kind){
    if(!file)return null;
    const allowed=kind==='image'?allowedImage:allowedVideo;
    if(!allowed.has(file.type))throw Error(`Unsupported ${kind} type: ${file.name}`);
    if(file.size>80*1024*1024)throw Error(`"${file.name}" exceeds 80 MB. Compress large video before publishing.`);
    const assets=await siteHandle.getDirectoryHandle('assets',{create:true});
    const work=await assets.getDirectoryHandle('work',{create:true});
    const name=mediaName(file);await writeFile(work,name,file);
    return `assets/work/${name}`;
  }
  function validateUrl(raw){
    if(!raw)return '';
    try{
      const u=new URL(raw);const domain=u.hostname.replace(/^www\./,'');
      if(u.protocol!=='https:'||!['youtube.com','m.youtube.com','youtu.be','vimeo.com'].includes(domain))throw Error();
      return u.toString();
    }catch{throw Error('Video URL must be a valid HTTPS YouTube or Vimeo link.');}
  }
  $('#project-form').addEventListener('submit',async event=>{
    event.preventDefault();if(!siteHandle){say('First click Choose website folder. Your projects need somewhere to be saved.',true);return;}
    const title=f('title').value.trim(),summary=f('summary').value.trim();
    if(!title||!summary){say('A title and summary are required.',true);return;}
    const saveButton=$('#save-project');saveButton.disabled=true;saveButton.textContent='Saving project…';
    try{
      const previous=current()||{};
      let slug=previous.slug||slugify(title);
      if(!previous.slug){const base=slug;let n=2;while(projects.some(p=>p.slug===slug))slug=`${base}-${n++}`;}
      const next={...previous,id:previous.id||uuid(),slug,title,
        category:f('category').value,year:f('year').value.trim(),role:f('role').value.trim(),
        summary,brief:f('brief').value.trim(),direction:f('direction').value.trim(),
        deliverables:f('deliverables').value.trim(),featured:f('featured').checked,
        visible:f('visible').checked,videoUrl:validateUrl(f('videoUrl').value.trim())};
      next.gallery=Array.isArray(previous.gallery)?[...previous.gallery]:[];
      if($('#clear-gallery').checked)next.gallery=[];
      if(ids.cover.files[0])next.cover=await saveMedia(ids.cover.files[0],'image');
      for(const file of ids.gallery.files){const path=await saveMedia(file,'image');next.gallery.push({src:path,alt:`${title} project detail`});}
      if(ids.video.files[0])next.videoFile=await saveMedia(ids.video.files[0],'video');
      const index=projects.findIndex(p=>p.id===next.id);
      if(index>=0)projects[index]=next;else projects.unshift(next);
      const h=await getDataHandle(siteHandle);const writer=await h.createWritable();
      await writer.write(JSON.stringify({version:1,projects},null,2)+'\n');await writer.close();
      currentId=next.id;edit(next.id);
      say('Saved successfully to your website folder. Commit and push these changes to GitHub to update the live site.');
      $('#save-state').textContent='Saved locally ✓';
    }catch(error){say('Unable to save: '+error.message,true);console.error(error);}
    finally{saveButton.disabled=false;saveButton.textContent='Save project & media';}
  });
  $('#remove-project').addEventListener('click',async()=>{
    const p=current();if(!p||!siteHandle)return;
    if(!confirm(`Delete "${p.title}" from the website project list? Original media files will not be deleted.`))return;
    const before=[...projects];projects=projects.filter(x=>x.id!==p.id);
    try{const h=await getDataHandle(siteHandle);const w=await h.createWritable();await w.write(JSON.stringify({version:1,projects},null,2)+'\n');await w.close();newProject();say('Project removed from the project list. Existing media files were kept.');}
    catch(e){projects=before;say('Unable to delete: '+e.message,true);}
  });
  $('#export-json').addEventListener('click',()=>{
    const data=JSON.stringify({version:1,projects},null,2)+'\n';
    const a=document.createElement('a');const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
    a.href=url;a.download='projects-backup.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2500);
    say('JSON backup downloaded. Note: media files are separate and should be backed up from assets/work/.');
  });
  // Initial read-only preview, for convenience before selecting a writable folder.
  fetch('data/projects.json',{cache:'no-store'}).then(r=>r.json()).then(data=>{
    if(Array.isArray(data.projects))projects=data.projects;
    newProject();
  }).catch(()=>newProject());
})();
