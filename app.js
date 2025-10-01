// =============================
// Directorio con IndexedDB (idb)
// Interfaz con estilo cristalina + animaciones + tabla ordenada
// =============================

// Referencias del DOM (se cargará este script al final del body)
const btnGuardar = document.getElementById('btnGuardar');
const form = document.getElementById('formDirectorio');
const tbody = document.getElementById('lista'); // tbody de la tabla
const badgeContador = document.getElementById('contador');
const toastEl = document.getElementById('toast');

// Constantes de DB
const DB_Name = 'directorio-db';
const STORE = 'usuarios';
let db;        // instancia de la base de datos
let editId = null; // id del registro que se está editando (si aplica)

// =============================
// Utilidades UI
// =============================
function toast(msg = 'Hecho ✅', timeout = 1800) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  window.clearTimeout(toastEl._hideTimer);
  toastEl._hideTimer = setTimeout(() => toastEl.classList.remove('show'), timeout);
}

function updateContador(n) { badgeContador.textContent = n ?? 0; }

// Sanear valores (simple)
function cleanText(v) { return (v ?? '').toString().trim(); }

// =============================
  // Apertura / creación de DB
// =============================
async function abrirDB() {
  if (!window.idb) {
    console.warn('Librería idb no encontrada. Verifica la conexión a Internet.');
    toast('⚠️ No se pudo cargar idb (revisa tu conexión).');
    throw new Error('idb missing');
  }
  db = await idb.openDB(DB_Name, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      }
    }
  });
}

// =============================
// CRUD
// =============================
async function agregarUsuario(datos) { // CREATE / UPDATE
  const tx = db.transaction(STORE, 'readwrite');
  if (datos.id) { // update
    await tx.store.put(datos);
  } else { // nuevo
    delete datos.id;
    datos.id = await tx.store.add(datos);
  }
  await tx.done;
  return datos.id;
}

async function traerTodos() { // READ
  const tx = db.transaction(STORE, 'readonly');
  const usuarios = await tx.store.getAll();
  await tx.done;
  // Orden alfabético por nombre para mejor experiencia
  return usuarios.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
}

async function borrarUsuario(id) { // DELETE
  const tx = db.transaction(STORE, 'readwrite');
  await tx.store.delete(id);
  await tx.done;
}

// =============================
// Pintar tabla
// =============================
async function pintar() {
  const usuarios = await traerTodos();
  tbody.innerHTML = '';
  updateContador(usuarios.length);

  usuarios.forEach((u, idx) => {
    const tr = document.createElement('tr');

    const tdIdx = document.createElement('td');
    tdIdx.textContent = String(idx + 1).padStart(2, '0');

    const tdNom = document.createElement('td');
    tdNom.textContent = u.nombre;

    const tdTel = document.createElement('td');
    tdTel.textContent = u.telefono;

    const tdCiu = document.createElement('td');
    tdCiu.textContent = u.ciudad;

    const tdAcc = document.createElement('td');
    const actions = document.createElement('div');
    actions.className = 'actions';

    const btnEdit = document.createElement('button');
    btnEdit.className = 'icon-btn';
    btnEdit.type = 'button';
    btnEdit.textContent = '📝 Editar';
    btnEdit.onclick = () => cargarForm(u);

    const btnDel = document.createElement('button');
    btnDel.className = 'icon-btn delete';
    btnDel.type = 'button';
    btnDel.textContent = '🗑️ Borrar';
    btnDel.onclick = async () => {
      if (confirm(`¿Eliminar a "${u.nombre}"?`)) {
        await borrarUsuario(u.id);
        toast('🗑️ Registro eliminado');
        await pintar();
      }
    };

    actions.appendChild(btnEdit);
    actions.appendChild(btnDel);
    tdAcc.appendChild(actions);

    tr.appendChild(tdIdx);
    tr.appendChild(tdNom);
    tr.appendChild(tdTel);
    tr.appendChild(tdCiu);
    tr.appendChild(tdAcc);

    tbody.appendChild(tr);
  });
}

// =============================
// Formulario
// =============================
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const datos = {
    nombre: cleanText(form.nombreUsuario.value),
    telefono: cleanText(form.numeroTel.value),
    ciudad: cleanText(form.ciudad.value)
  };
  if (editId) datos.id = editId;

  await agregarUsuario(datos);
  editId = null; // salir del modo edición
  btnGuardar.textContent = '➕ Agregar Usuario';
  form.reset();
  toast('✅ Guardado con éxito');
  await pintar();
});

function cargarForm(usuario) {
  editId = usuario.id;
  form.nombreUsuario.value = usuario.nombre;
  form.numeroTel.value = usuario.telefono;
  form.ciudad.value = usuario.ciudad;
  btnGuardar.textContent = '💾 Guardar cambios';
  toast('✍️ Editando registro');
}

// =============================
// Init
// =============================
window.addEventListener('DOMContentLoaded', async () => {
  try {
    await abrirDB();
    await pintar();
  } catch (err) {
    console.error(err);
  }
});