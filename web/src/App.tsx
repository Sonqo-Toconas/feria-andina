import estilos from "./App.module.css";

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
          <p className={estilos.estado}>
            El catálogo se encuentra en desarrollo.
          </p>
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