import { execSync } from 'child_process'; // NOSONAR
import { existsSync } from 'fs'; // NOSONAR
import { BaseExecutor } from './BaseExecutor';
import { CamelCommandBuilder, CommandBuilderConfig } from './builders/CamelCommandBuilder';
import { CamelLauncherExecutorConfig } from './types/ExecutorConfig';
import { CommandContext } from './types/ExecutorTypes';
import { KaotoCatalogService } from '../services/KaotoCatalogService';

/**
 * Executes Camel Launcher JAR directly using java -jar with runtime system properties when required.
 */
export class CamelLauncherExecutor extends BaseExecutor {
	private static readonly JAVA_EXECUTABLE = 'java';
	private readonly jarPath: string;

	constructor(config: CamelLauncherExecutorConfig, jarPath: string) {
		super(config, {
			executable: CamelLauncherExecutor.JAVA_EXECUTABLE,
			prefixArgs: ['-jar', CamelCommandBuilder.strongQuote(jarPath)],
		});
		this.jarPath = jarPath;
	}

	protected override async buildCommandBuilderConfig(context?: CommandContext): Promise<CommandBuilderConfig> {
		const catalogService = KaotoCatalogService.getInstance();
		const catalog = await this.getSelectedCatalog(context);
		const runtimeSystemProps = this.getRuntimeSystemProperties(catalogService, catalog);

		return {
			executable: CamelLauncherExecutor.JAVA_EXECUTABLE,
			prefixArgs: [...runtimeSystemProps, '-jar', CamelCommandBuilder.strongQuote(this.jarPath)],
		};
	}

	getJarPath(): string {
		return this.jarPath;
	}

	async isAvailable(): Promise<boolean> {
		if (!existsSync(this.jarPath)) {
			return false;
		}
		try {
			execSync('java -version', { stdio: 'pipe' });
			return true;
		} catch {
			return false;
		}
	}
}
