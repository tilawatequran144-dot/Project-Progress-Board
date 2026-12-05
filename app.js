// 1) Paste your Firebase web-app configuration below from Firebase Console.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, collection, doc, addDoc, getDocs, updateDoc, deleteDoc,
  serverTimestamp, query, orderBy
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAvOErQQD5FqBL0E_-r2ayIcXjja3KE24I",
  authDomain: "project-progress-board.firebaseapp.com",
  projectId: "project-progress-board",
  storageBucket: "project-progress-board.firebasestorage.app",
  messagingSenderId: "498494605482",
  appId: "1:498494605482:web:fa9a15fb5a539ccceb28d3",
  measurementId: "G-MKP6LLJPQF"
};

const configReady = !Object.values(firebaseConfig).some(v => String(v).startsWith("PASTE_") || String(v).includes("YOUR_PROJECT_ID"));
let auth, db;
if (configReady) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

const $ = id => document.getElementById(id);
const authView = $("authView"), appView = $("appView");
let currentUser = null, projects = [], tasks = [], activeProject = null, isSignup = false;
const stages = [
  {id:"todo",name:"To Do",cls:"todo"},
  {id:"progress",name:"In Progress",cls:"progress"},
  {id:"done",name:"Completed",cls:"done"}
];
const projectRef = () => collection(db,"users",currentUser.uid,"projects");
const taskRef = projectId => collection(db,"users",currentUser.uid,"projects",projectId,"tasks");
const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)}
function openDialog(id){$(id).showModal()}
function closeDialog(id){$(id).close()}
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeDialog(b.dataset.close)));

function showApp(user){
  currentUser=user; authView.classList.add("hidden");appView.classList.remove("hidden");
  $("userEmail").textContent=user.email;$("avatarLetter").textContent=(user.email||"U")[0].toUpperCase();
  $("welcomeTitle").textContent="Welcome back!";
  loadProjects();
}
function showAuth(){appView.classList.add("hidden");authView.classList.remove("hidden")}
if (configReady) onAuthStateChanged(auth, user => user ? showApp(user) : showAuth());

$("authToggle").addEventListener("click",()=>{
  isSignup=!isSignup;
  $("authSubmit").textContent=isSignup?"Create account":"Sign in";
  $("authHint").textContent=isSignup?"Already have an account?":"New here?";
  $("authToggle").textContent=isSignup?"Sign in":"Create an account";
  $("password").autocomplete=isSignup?"new-password":"current-password";
  $("authMessage").textContent="";
});
$("authForm").addEventListener("submit",async e=>{
  e.preventDefault();$("authMessage").textContent="";
  if(!configReady){$("authMessage").textContent="First add your Firebase config in app.js (see README).";return}
  const email=$("email").value.trim(),password=$("password").value;
  try{
    $("authSubmit").disabled=true;
    if(isSignup) await createUserWithEmailAndPassword(auth,email,password);
    else await signInWithEmailAndPassword(auth,email,password);
  }catch(err){
  console.error("Firebase Authentication Error:", err);
  $("authMessage").textContent =
    `${err.code || "unknown"}: ${err.message || "Unknown error"}`;
}
finally{
  $("authSubmit").disabled=false;
}
});
function authError(code){
  const map={"auth/email-already-in-use":"This email is already registered.","auth/invalid-email":"Enter a valid email address.","auth/weak-password":"Password must be at least 6 characters.","auth/invalid-credential":"Incorrect email or password.","auth/too-many-requests":"Too many attempts. Try again later."};
  return map[code]||"Could not sign in. Check Firebase setup and try again.";
}
$("logoutBtn").addEventListener("click",()=>signOut(auth));
$("profileMenu").addEventListener("click",()=>toast(currentUser.email));

async function loadProjects(){
  try{
    const snap=await getDocs(query(projectRef(),orderBy("createdAt","desc")));
    projects=snap.docs.map(d=>({id:d.id,...d.data()}));
    await loadAllTasks();renderProjects();
  }catch(err){toast("Could not load projects: "+err.message)}
}
async function loadAllTasks(){
  tasks=[];
  for(const p of projects){
    const snap=await getDocs(taskRef(p.id));
    snap.forEach(d=>tasks.push({id:d.id,projectId:p.id,...d.data()}));
  }
  $("projectCount").textContent=projects.length;
  $("taskCount").textContent=tasks.length;
  $("completedCount").textContent=tasks.filter(t=>t.stage==="done").length;
}
function renderProjects(){
  $("projectGrid").classList.remove("hidden");$("boardSection").classList.add("hidden");
  $("sectionTitle").textContent="My Projects";
  const grid=$("projectGrid");
  if(!projects.length){grid.innerHTML='<div class="empty"><b>Your workspace starts here</b>Create your first private project to begin tracking tasks.</div>';return}
  grid.innerHTML=projects.map((p,i)=>`
    <article class="project-card">
      <div class="project-card-top"><div class="project-icon">${["▱","✦","◈","⌘"][i%4]}</div>
        <div><h3>${safe(p.name)}</h3><p>${safe(p.description||"No description added")}</p></div>
        <div class="project-actions"><button class="icon-btn" data-edit-project="${p.id}" title="Edit project">✎</button><button class="icon-btn" data-delete-project="${p.id}" title="Delete project">⌫</button></div>
      </div>
      <button class="project-open" data-open-project="${p.id}">Open project →</button>
    </article>`).join("");
  grid.querySelectorAll("[data-open-project]").forEach(b=>b.onclick=()=>openProject(b.dataset.openProject));
  grid.querySelectorAll("[data-edit-project]").forEach(b=>b.onclick=()=>editProject(b.dataset.editProject));
  grid.querySelectorAll("[data-delete-project]").forEach(b=>b.onclick=()=>removeProject(b.dataset.deleteProject));
}
function openProject(id){
  activeProject=projects.find(p=>p.id===id);if(!activeProject)return;
  $("projectGrid").classList.add("hidden");$("boardSection").classList.remove("hidden");
  $("sectionTitle").textContent=activeProject.name;$("boardTitle").textContent=activeProject.name;
  renderBoard();
}
$("backToProjects").onclick=renderProjects;
function renderBoard(){
  $("kanban").innerHTML=stages.map(s=>{
    const list=tasks.filter(t=>t.projectId===activeProject.id&&t.stage===s.id);
    return `<section class="kanban-column ${s.cls}"><div class="column-head">${s.name}<span>${list.length}</span></div><div class="task-list">
      ${list.map(t=>`<article class="task-card"><div class="task-top"><h4>${safe(t.title)}</h4><button class="icon-btn" data-edit-task="${t.id}" title="Edit">✎</button></div>
      ${t.description?`<p>${safe(t.description)}</p>`:""}<div class="task-meta">${t.dueDate?"▦ Due "+safe(t.dueDate):"No due date"}</div>
      <div class="task-controls">
      ${s.id!=="todo"?`<button data-move-task="${t.id}" data-stage="todo">← To Do</button>`:""}
      ${s.id!=="progress"?`<button data-move-task="${t.id}" data-stage="progress">In Progress</button>`:""}
      ${s.id!=="done"?`<button data-move-task="${t.id}" data-stage="done">Completed →</button>`:""}
      <button class="danger" data-delete-task="${t.id}">Delete</button></div></article>`).join("")}
      </div><button class="add-task" data-add-task="${s.id}">＋ Add Task</button></section>`;
  }).join("");
  $("kanban").querySelectorAll("[data-add-task]").forEach(b=>b.onclick=()=>editTask(null,b.dataset.addTask));
  $("kanban").querySelectorAll("[data-edit-task]").forEach(b=>b.onclick=()=>editTask(b.dataset.editTask));
  $("kanban").querySelectorAll("[data-delete-task]").forEach(b=>b.onclick=()=>removeTask(b.dataset.deleteTask));
  $("kanban").querySelectorAll("[data-move-task]").forEach(b=>b.onclick=()=>moveTask(b.dataset.moveTask,b.dataset.stage));
}
function editProject(id){
  const p=projects.find(x=>x.id===id);$("editingProjectId").value=id;
  $("projectDialogTitle").textContent="Edit project";$("projectName").value=p.name;$("projectDescription").value=p.description||"";
  openDialog("projectDialog");
}
function newProject(){
  $("editingProjectId").value="";$("projectDialogTitle").textContent="Create a project";
  $("projectName").value="";$("projectDescription").value="";openDialog("projectDialog");
}
$("createProjectBtn").onclick=newProject;$("createProjectNav").onclick=newProject;
$("projectForm").addEventListener("submit",async e=>{
  e.preventDefault();const id=$("editingProjectId").value;
  const data={name:$("projectName").value.trim(),description:$("projectDescription").value.trim(),updatedAt:serverTimestamp()};
  if(!data.name)return;
  try{
    if(id)await updateDoc(doc(db,"users",currentUser.uid,"projects",id),data);
    else await addDoc(projectRef(),{...data,createdAt:serverTimestamp()});
    closeDialog("projectDialog");await loadProjects();toast(id?"Project updated":"Project created");
  }catch(err){toast("Save failed: "+err.message)}
});
async function removeProject(id){
  const p=projects.find(x=>x.id===id);if(!confirm(`Delete "${p.name}" and all its tasks?`))return;
  try{
    const snap=await getDocs(taskRef(id));
    await Promise.all(snap.docs.map(d=>deleteDoc(d.ref)));
    await deleteDoc(doc(db,"users",currentUser.uid,"projects",id));
    if(activeProject?.id===id)activeProject=null;
    await loadProjects();toast("Project deleted");
  }catch(err){toast("Delete failed: "+err.message)}
}
function editTask(id,defaultStage="todo"){
  const t=id?tasks.find(x=>x.id===id):null;
  $("editingTaskId").value=id||"";$("taskDialogTitle").textContent=t?"Edit task":"Add a task";
  $("taskTitle").value=t?.title||"";$("taskDescription").value=t?.description||"";
  $("taskDue").value=t?.dueDate||"";$("taskStage").value=t?.stage||defaultStage;
  openDialog("taskDialog");
}
$("taskForm").addEventListener("submit",async e=>{
  e.preventDefault();const id=$("editingTaskId").value;
  const data={title:$("taskTitle").value.trim(),description:$("taskDescription").value.trim(),dueDate:$("taskDue").value,stage:$("taskStage").value,updatedAt:serverTimestamp()};
  if(!data.title)return;
  try{
    if(id)await updateDoc(doc(db,"users",currentUser.uid,"projects",activeProject.id,"tasks",id),data);
    else await addDoc(taskRef(activeProject.id),{...data,createdAt:serverTimestamp()});
    closeDialog("taskDialog");await loadAllTasks();renderBoard();toast(id?"Task updated":"Task added");
  }catch(err){toast("Save failed: "+err.message)}
});
async function moveTask(id,stage){
  try{await updateDoc(doc(db,"users",currentUser.uid,"projects",activeProject.id,"tasks",id),{stage,updatedAt:serverTimestamp()});await loadAllTasks();renderBoard();toast("Task moved")}
  catch(err){toast("Could not move task: "+err.message)}
}
async function removeTask(id){
  if(!confirm("Delete this task?"))return;
  try{await deleteDoc(doc(db,"users",currentUser.uid,"projects",activeProject.id,"tasks",id));await loadAllTasks();renderBoard();toast("Task deleted")}
  catch(err){toast("Delete failed: "+err.message)}
}
document.querySelectorAll(".nav-link[data-view]").forEach(b=>b.addEventListener("click",renderProjects));

if(!configReady){
  $("authMessage").textContent="Setup required: add your Firebase web config in app.js. Follow README.md.";
}
