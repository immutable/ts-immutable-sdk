import { WidgetConfiguration } from '../widgets/definitions/configurations/widget';
import { SemanticVersion } from '../widgets/definitions/types';

/**
 * Represents the configuration options for instantiating the Commerce Widgets factory.
 * @property {WidgetConfiguration} config - global configuration options for the widgets.
 * @property {SemanticVersion | undefined} version - an alpha of the widgets in the SDK's major, to try a prerelease (not for production).
 *   Anything else is ignored: the newest stable widgets release in the SDK's major is loaded.
 */
export type WidgetsInit = {
  config: WidgetConfiguration;
  version?: SemanticVersion;
};
