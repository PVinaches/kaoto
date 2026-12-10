import './RuntimeIcon.scss';

import camelLogo from '../../../assets/runtime-logos/camel-logo.svg';
import citrusLogo from '../../../assets/runtime-logos/citrus-logo.png';
import quarkusLogo from '../../../assets/runtime-logos/quarkus-logo.svg';
import redhatLogo from '../../../assets/runtime-logos/redhat-logo.svg';
import springBootLogo from '../../../assets/runtime-logos/springboot-logo.svg';

/**
 * The logo of a runtime or of a catalog name, e.g. `Quarkus` or `Camel Main 4.0.0.redhat-00001`.
 * The match ignores case and whitespace; Red Hat catalogs get the Red Hat logo, anything unknown the Camel one.
 */
export const getRuntimeIcon = (runtimeOrName: string = '') => {
  const normalized = runtimeOrName.toLowerCase().replace(/\s/g, '');

  if (normalized.includes('redhat')) {
    return <img className="cs--runtime-icon" src={redhatLogo} alt="Red Hat logo" />;
  }

  if (normalized.includes('citrus')) {
    return <img className="cs--runtime-icon" src={citrusLogo} alt="Citrus logo" />;
  }

  if (normalized.includes('quarkus')) {
    return <img className="cs--runtime-icon" src={quarkusLogo} alt="Quarkus logo" />;
  }

  if (normalized.includes('springboot')) {
    return <img className="cs--runtime-icon" src={springBootLogo} alt="Spring Boot logo" />;
  }

  return <img className="cs--runtime-icon" src={camelLogo} alt="Apache Camel logo" />;
};
