export declare type PrecompiledExpression = (scope: any) => any;
export declare const registerExpressions: (compiled: Record<string, PrecompiledExpression>) => void;
export declare const createApp: (imports: import("./types").PetiteVueImports, initialData?: any) => {
    directive(name: string, def?: import("./directives").Directive<Element> | undefined): import("./directives").Directive<Element> | any;
    mount(el?: string | Element | null | undefined): any | undefined;
    unmount(): void;
};
export { nextTick } from './scheduler';
