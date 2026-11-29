import {
    INestApplication,
    MiddlewareConsumer,
    Module,
    NestModule,
} from '@nestjs/common';
import { NodeAdapter } from '@nestjs/platform-node';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { ClsMiddleware, ClsModule } from '../../src';
import { expectErrorIdsRest, expectOkIdsRest } from './expect-ids-rest';
import { TestHttpController, TestHttpService } from './http.app';
import { TestMiddleware } from '../common/test.middleware';

let app: INestApplication;

const expectMiddlewareIdSet = (path: string) => (app: INestApplication) =>
    request(app.getHttpServer())
        .get(path)
        .expect(200)
        .then((r) => {
            expect(r.body.fromMiddleware).toEqual(expect.any(String));
        });

describe('Http Node App - Auto bound Middleware', () => {
    @Module({
        imports: [
            ClsModule.forRoot({
                middleware: { mount: true, generateId: true },
            }),
        ],
        providers: [TestHttpService],
        controllers: [TestHttpController],
    })
    class TestAppWithAutoBoundMiddleware implements NestModule {
        configure(consumer: MiddlewareConsumer) {
            consumer.apply(TestMiddleware).forRoutes('/');
        }
    }

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [TestAppWithAutoBoundMiddleware],
        }).compile();
        app = moduleFixture.createNestApplication(new NodeAdapter());
        await app.listen(0);
    });

    afterAll(() => app.close());

    it.each([
        ['OK', expectOkIdsRest('/hello')],
        ['OK (on root path)', expectOkIdsRest('/')],
        ['ERROR', expectErrorIdsRest('/error')],
        ['OK (middleware ran)', expectMiddlewareIdSet('/hello')],
    ])('works with %s response', (_, func: any) => {
        return func(app);
    });

    it('does not leak context', () => {
        return Promise.all(Array(10).fill(app).map(expectOkIdsRest('/hello')));
    });
});

describe('Http Node App - Auto bound Middleware + global prefix', () => {
    @Module({
        imports: [
            ClsModule.forRoot({
                middleware: { mount: true, generateId: true },
            }),
        ],
        providers: [TestHttpService],
        controllers: [TestHttpController],
    })
    class TestAppWithAutoBoundMiddleware implements NestModule {
        configure(consumer: MiddlewareConsumer) {
            consumer.apply(TestMiddleware).forRoutes('/');
        }
    }

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [TestAppWithAutoBoundMiddleware],
        }).compile();
        app = moduleFixture.createNestApplication(new NodeAdapter());
        app.setGlobalPrefix('api');
        await app.init();
    });

    it.each([
        ['OK', expectOkIdsRest('/api/hello')],
        ['OK (on root path)', expectOkIdsRest('/api')],
        ['ERROR', expectErrorIdsRest('/api/error')],
        ['OK (middleware ran)', expectMiddlewareIdSet('/api/hello')],
    ])('works with %s response', (_, func: any) => {
        return func(app);
    });
});

describe.each(['*', '{*path}', '/'])(
    'Http Node App - Manually bound Middleware in AppModule (forRoutes("%s"))',
    (mountPoint) => {
        @Module({
            imports: [ClsModule.forRoot({ middleware: { generateId: true } })],
            providers: [TestHttpService],
            controllers: [TestHttpController],
        })
        class TestAppWithManuallyBoundMiddleware implements NestModule {
            configure(consumer: MiddlewareConsumer) {
                consumer
                    .apply(ClsMiddleware)
                    .forRoutes(mountPoint)
                    .apply(TestMiddleware)
                    .forRoutes(mountPoint);
            }
        }

        beforeAll(async () => {
            const moduleFixture: TestingModule = await Test.createTestingModule(
                {
                    imports: [TestAppWithManuallyBoundMiddleware],
                },
            ).compile();
            app = moduleFixture.createNestApplication(new NodeAdapter());
            await app.init();
        });

        it.each([
            ['OK', expectOkIdsRest('/hello')],
            ['OK (on root path)', expectOkIdsRest('/')],
            ['ERROR', expectErrorIdsRest('/error')],
            ['OK (middleware ran)', expectMiddlewareIdSet('/hello')],
        ])('works with %s response', (_, func: any) => {
            return func(app);
        });
    },
);

describe('Http Node App - Auto bound Guard', () => {
    @Module({
        imports: [
            ClsModule.forRoot({
                guard: { mount: true, generateId: true },
            }),
        ],
        providers: [TestHttpService],
        controllers: [TestHttpController],
    })
    class TestAppWithAutoBoundGuard {}

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [TestAppWithAutoBoundGuard],
        }).compile();
        app = moduleFixture.createNestApplication(new NodeAdapter());
        await app.listen(0);
    });

    afterAll(() => app.close());

    it.each([
        ['OK', expectOkIdsRest('/hello')],
        ['ERROR', expectErrorIdsRest('/error')],
    ])('works with %s response', (_, func: any) => {
        return func(app);
    });

    it.each([
        ['OK', expectOkIdsRest('/hello')],
        ['ERROR', expectErrorIdsRest('/error')],
    ])('does not leak context with %s response', (_, func: any) => {
        return Promise.all(Array(10).fill(app).map(func));
    });
});

describe('Http Node App - Auto bound Interceptor', () => {
    @Module({
        imports: [
            ClsModule.forRoot({
                interceptor: { mount: true, generateId: true },
            }),
        ],
        providers: [TestHttpService],
        controllers: [TestHttpController],
    })
    class TestAppWithAutoBoundInterceptor {}

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [TestAppWithAutoBoundInterceptor],
        }).compile();
        app = moduleFixture.createNestApplication(new NodeAdapter());
        await app.listen(0);
    });

    afterAll(() => app.close());

    it('works with OK response', () => {
        return expectOkIdsRest('/hello')(app);
    });

    it('does not leak context', () => {
        return Promise.all(Array(10).fill(app).map(expectOkIdsRest('/hello')));
    });
});

describe('Http Node App - All enhancers auto-bound', () => {
    @Module({
        imports: [
            ClsModule.forRoot({
                middleware: {
                    mount: true,
                    generateId: true,
                    idGenerator: () => 'middleware',
                },
                guard: {
                    mount: true,
                    generateId: true,
                    idGenerator: () => 'guard',
                },
                interceptor: {
                    mount: true,
                    generateId: true,
                    idGenerator: () => 'interceptor',
                },
            }),
        ],
        providers: [TestHttpService],
        controllers: [TestHttpController],
    })
    class TestAppWithAllAutoBoundEnhancers implements NestModule {
        configure(consumer: MiddlewareConsumer) {
            consumer.apply(TestMiddleware).forRoutes('/');
        }
    }

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [TestAppWithAllAutoBoundEnhancers],
        }).compile();
        app = moduleFixture.createNestApplication(new NodeAdapter());
        await app.init();
    });

    it('should use context from the first enhancer with OK response', () => {
        return expectOkIdsRest('/hello', 'middleware')(app);
    });
});
