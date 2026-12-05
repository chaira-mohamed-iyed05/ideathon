import { Icon } from "./Icon";

export function HowItWorks({ steps }) {
  return (
    <section id="how">
      <div className="wrap">
        <div className="sh">
          <h2>How it works</h2>
          <p>From idea to a balanced team in four steps.</p>
        </div>
        <div className="steps">
          {steps.map((step) => (
            <div className="step" key={step.title}>
              <div className="ic">
                <Icon name={step.icon} />
              </div>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
