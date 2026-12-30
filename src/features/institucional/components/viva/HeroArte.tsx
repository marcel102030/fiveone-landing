import multidao from "../../assets/images/viva-multidao.webp";
import marcelo from "../../assets/images/marcelo-recorte.webp";

/** Arte da capa: a multidão com a figura iluminada e o Marcelo dentro da cena. */
export default function HeroArte() {
  return (
    <div className="viva-arte" aria-hidden>
      <img src={multidao} alt="" className="viva-multidao" draggable={false} />
      <div className="viva-luz" />
      <img src={marcelo} alt="" width={900} height={892} className="viva-marcelo" draggable={false} />
      <div className="viva-sombra" />
    </div>
  );
}
