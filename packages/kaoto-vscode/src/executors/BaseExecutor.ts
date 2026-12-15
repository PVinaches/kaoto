import { ShellQuotedString, Uri } from 'vscode';
import { CatalogLibraryEntry } from '@kaoto/camel-catalog/types';
import { ICamelExecutor } from './ICamelExecutor';
import { CamelCommandBuilder, CommandBuilderConfig } from './builders/CamelCommandBuilder';
import { ExecutorConfig } from './types/ExecutorConfig';
import { CamelCommand, CommandArguments, CommandContext, CommandResult, RuntimeType } from './types/ExecutorTypes';
import { KaotoCatalogService } from '../services/KaotoCatalogService';
import { isRedHatBuild } from '../utils/Version';

/**
 * Base executor using template method pattern.
 * Subclasses override buildCommandBuilderConfig() to provide dynamic prefix args per execution.
 */
export abstract class BaseExecutor implements ICamelExecutor {
	constructor(
		protected readonly config: ExecutorConfig,
		private readonly defaultBuilderConfig: CommandBuilderConfig,
	) {}

	getConfig(): ExecutorConfig {
		return this.config;
	}

	async execute(command: CamelCommand, args: CommandArguments, context?: CommandContext): Promise<CommandResult> {
		if (!(await this.isAvailable())) {
			throw new Error(`Executor ${this.config.type} is not available`);
		}

		const builderConfig = await this.buildCommandBuilderConfig({ ...context, command });
		const builder = new CamelCommandBuilder(builderConfig);
		return builder.buildCommand(command, args, context);
	}

	/**
	 * Template method: return the CommandBuilderConfig for this execution.
	 * Default implementation returns the static config from construction.
	 * Subclasses override to compute dynamic prefix args per execution.
	 */
	protected async buildCommandBuilderConfig(_context?: CommandContext): Promise<CommandBuilderConfig> {
		return this.defaultBuilderConfig;
	}

	protected async getSelectedCatalog(context?: CommandContext): Promise<CatalogLibraryEntry | undefined> {
		const resourceUri = context?.cwd ? Uri.file(context.cwd) : undefined;
		return KaotoCatalogService.getInstance().getSelectedIntegrationCatalog(resourceUri);
	}

	/**
	 * Runtime -D system properties use ShellQuoting.Strong to prevent:
	 * - PowerShell: interpreting dots as property access (e.g., -Dcamel.jbang → -Dcamel + .jbang)
	 * - bash: potential issues with special chars in URLs (registry URIs)
	 */
	protected getRuntimeSystemProperties(catalogService: KaotoCatalogService, catalog: CatalogLibraryEntry | undefined): ShellQuotedString[] {
		if (!catalog) {
			return [];
		}

		const runtime = catalogService.getRuntimeForCLI(catalog);
		const sq = CamelCommandBuilder.strongQuote;
		const properties: ShellQuotedString[] = [];

		if (runtime === RuntimeType.QUARKUS) {
			const quarkusVersion = catalog.frameworkVersion || catalog.camelCatalogVersion || catalog.version;
			if (!quarkusVersion) {
				return [];
			}
			properties.push(sq(`-Dcamel.jbang.quarkusVersion=${quarkusVersion}`));

			if (isRedHatBuild(quarkusVersion)) {
				properties.push(
					sq('-Dcamel.jbang.quarkusGroupId=com.redhat.quarkus.platform'),
					sq('-Dcamel.jbang.quarkus.platform.url=https://registry.quarkus.redhat.com/client/platforms'),
					sq('-Dcamel.jbang.quarkusExtensionRegistryBaseUri=https://registry.quarkus.redhat.com/'),
				);
			}
		} else if (runtime === RuntimeType.SPRING_BOOT) {
			const camelSpringBootVersion = catalogService.getCamelSpringBootVersionForCLI(catalog);
			if (camelSpringBootVersion) {
				properties.push(sq(`-Dcamel.jbang.camelSpringBootVersion=${camelSpringBootVersion}`));
			}
			if (catalog.frameworkVersion) {
				properties.push(sq(`-Dcamel.jbang.springBootVersion=${catalog.frameworkVersion}`));
			}
		}

		return properties;
	}

	abstract isAvailable(): Promise<boolean>;

	getVersion(): string {
		return this.config.version;
	}
}
