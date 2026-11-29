import { DynamicModule, Module, Type } from '@nestjs/common';
import { ClsModuleAsyncOptions, ClsModuleOptions } from '../cls.options.js';

import { ClsPlugin } from '../plugin/cls-plugin.interface.js';
import { ClsPluginsModule } from '../plugin/cls-plugins.module.js';
import { ProxyProviderManager } from '../proxy-provider/proxy-provider-manager.js';
import { ClsModuleProxyProviderOptions } from '../proxy-provider/proxy-provider.interfaces.js';
import { ClsCommonModule } from './cls-common.module.js';
import { ClsRootModule } from './cls-root.module.js';

/**
 * ClsModule is the main entry point for configuring the CLS module.
 */
@Module({
    imports: [ClsCommonModule],
    exports: [ClsCommonModule],
})
export class ClsModule {
    /**
     * Configures the CLS module for root.
     *
     * Provides the `ClsService` and registered Proxy Providers for injection.
     */
    static forRoot(options?: ClsModuleOptions): DynamicModule {
        return {
            module: ClsModule,
            imports: [
                ClsRootModule.forRoot(options),
                ...ClsPluginsModule.createPluginModules(options?.plugins),
            ],
            global: options?.global ?? false,
        };
    }

    /**
     * Configures the CLS module in the root with asynchronously provided configuration.
     *
     * Provides the `ClsService` and registered Proxy Providers for injection.
     */
    static forRootAsync(asyncOptions: ClsModuleAsyncOptions): DynamicModule {
        return {
            module: ClsModule,
            imports: [
                ClsRootModule.forRootAsync(asyncOptions),
                ...ClsPluginsModule.createPluginModules(asyncOptions.plugins),
            ],
            global: asyncOptions?.global ?? false,
        };
    }

    /**
     * Provides the `ClsService` for injection.
     */
    static forFeature(): DynamicModule;
    /**
     * Registers the given Class proxy providers in the module for injection along with `ClsService`.
     *
     * For advanced options, use `forFeatureAsync`.
     */
    static forFeature(...proxyProviderClasses: Array<Type>): DynamicModule;
    static forFeature(...proxyProviderClasses: Array<Type>): DynamicModule {
        const proxyProviders =
            ClsRootModule.createProxyClassProviders(proxyProviderClasses);
        return {
            module: ClsModule,
            providers: proxyProviders,
            exports: proxyProviders.map((p) => p.provide),
        };
    }

    /**
     * Registers the given Class or Factory proxy providers in the module along with `ClsService`.
     *
     * If used with `global: true`, makes the proxy provider available globally.
     */
    static forFeatureAsync(
        options: ClsModuleProxyProviderOptions,
    ): DynamicModule {
        const proxyProvider = ProxyProviderManager.createProxyProvider(options);
        const providers = [...(options.extraProviders ?? [])];
        return {
            module: ClsModule,
            imports: options.imports ?? [],
            providers: [...providers, proxyProvider],
            exports: [proxyProvider.provide],
            global: options.global ?? false,
        };
    }

    /**
     * Registers the given Plugins the module along with `ClsService`.
     */
    static registerPlugins(plugins: ClsPlugin[]): DynamicModule {
        return {
            module: ClsModule,
            imports: ClsPluginsModule.createPluginModules(plugins),
        };
    }
}
