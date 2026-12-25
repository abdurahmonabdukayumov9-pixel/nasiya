import back from "../assets/glass-back.svg";
import front from "../assets/glass-front.svg";
import knob from "../assets/glass-knob.svg";

// Yengil shisha shakl: 3 ta tayyor qatlam. Faqat CSS transform bilan harakatlanadi (WebGL yo'q).
export default function GlassObject() {
  return (
    <div className="glassobj" aria-hidden="true">
      <i className="gfloor" />
      <img src={back} alt="" /><img className="gknob" src={knob} alt="" /><img src={front} alt="" />
    </div>
  );
}
