import estilos from "./App.module.css";
import Catalogo from "./catalogo/componentes/Catalogo";
import { cooperativasDemo } from "./catalogo/cooperativasDemo";

export default function App() {
  return (
    <div className={estilos.aplicacion}>
      <header className={estilos.encabezado}>
        <div className={estilos.contenedor}>
          <h1 className={estilos.titulo}>Feria Andina</h1>
          <p className={estilos.descripcion}>
            Un espacio para acercar los productos de cooperativas y artesanos
            de la Quebrada y la Puna jujeña.
          </p>
        </div>
      </header>

      <main className={estilos.contenido}>
        <section className={estilos.seccion} aria-labelledby="titulo-catalogo">
          <h2 id="titulo-catalogo" className={estilos.subtitulo}>
            Catálogo de productos
          </h2>
          <Catalogo cooperativas={cooperativasDemo} />
        </section>
      </main>

      <footer className={estilos.pie}>
        <div className={estilos.contenedor}>
          <p>Feria Andina</p>
        </div>
      </footer>
    </div>
  );
}