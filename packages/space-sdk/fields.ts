// Substituto em tempo de execução do macro "@hatch/space-sdk/fields".
// No Muse, actionFields lê o esquema de cada ação na compilação e
// devolve os limites de cada campo. Aqui ele devolve objetos vazios:
// os formulários funcionam do mesmo jeito e a validação continua
// valendo no servidor (esquemas zod das ações).
export function actionFields(): any {
  const make = (): any =>
    new Proxy(function () {}, {
      get: () => make(),
      apply: () => ({}),
    });
  return make();
}
