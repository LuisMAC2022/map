// Guion compartido: cada problema es una escena del mismo día en el campus.
// Los textos de respaldo se usan si la entrega de una pareja todavía no carga.
const ESCENAS = {
  fes_directo: {
    hora: "06:40",
    titulo: "La parada",
    color: "#a58bff",
    letra: "F",
    linea: "Primero llega una persona. Luego tres. Luego veinte. Cada mañana la parada se llena siguiendo una curva que nadie ha dibujado.",
    pregunta: "¿A qué hora llega todo el mundo?"
  },
  estacionamiento: {
    hora: "07:30",
    titulo: "Los lugares",
    color: "#ffb45e",
    letra: "E",
    linea: "Los faros entran uno tras otro. Cada coche que da otra vuelta es alguien que llega tarde a clase.",
    pregunta: "¿Cuánto espacio necesita la gente que llega?"
  },
  basura: {
    hora: "13:00",
    titulo: "La botella",
    color: "#6fdc9a",
    letra: "P",
    linea: "Un refresco a la salida de la cafetería. La botella vacía busca un contenedor, y el contenedor está un poco lejos.",
    pregunta: "¿Dónde debería estar el contenedor para que nadie tenga que buscarlo?"
  },
  agua: {
    hora: "17:20",
    titulo: "El charco",
    color: "#5ec2ff",
    letra: "≈",
    linea: "Cae el aguacero de la tarde. Entre el A4 y el estacionamiento, el pasillo se vuelve un pequeño lago que se cruza de puntitas.",
    pregunta: "¿Cuánta agua cabe en ese pasillo?"
  }
};
