# Transpilación a Flet/Flutter/React (copy-paste referencia)

- `flet-box` es único motor + salida real; `App FletBox`/`Pantalla` = `flet-box`. `Flet`/`Flutter`/`React` son **strings** read-only en `CodeModal`, NO segundo engine, NOT 100% runnable.
- `serialize.js` `renderFletNode`/`renderFlutterNode`/`renderReactNode`. `WIDGET_PROPS`=67 + `flet-box`=57.
- **No `Tipo no convertido`.** `TRANSPILED_TYPES`=21 (`Text,Column,Row,Container,Card,Input,Button,FloatingActionButton,Icon,Image,Switch,Checkbox,Radio,Slider,Dropdown,Divider,ProgressBar,ListTile,ListView,Stack,GridView`); resto (46) **fallback genérico** `Container/div` + hijos + texto + `TODO verify`, no equivalente 1:1.
- `serializeFrameworkCoverage(screen)`: `usedTypes`,`explicitlyTranspiled`,`genericFallback`,`hundredPercentTranspiled`(=no fallback, NOT compilable),`verifiedRunnable:false`.
- Phase4 `scripts/transpile-verify.mjs` `npm run verify-transpile`: `python3 -m py_compile`,`import flet`,`esbuild --packages=external`,`dart/flutter analyze` si PATH; `flutter`/`dart` aquí NO. `verifiedRunnable` siempre false.
- Fase1 `widgetRegistry.js` `WidgetRegistry`+JSON canonical. Fase2 inspector `Frecuentes`,`Duplicar`,`Undo/Redo`, `Tabs` `Propiedades/Navegación`, header `Properties Inspector` quitado, acciones centradas, menos padding. 
- Verificado 2026-12-04: 67 tipos -> no `Tipo no convertido`, `TODO verify`, 21/46, `npm run check`=3 pre, `npm run ui`✅.
