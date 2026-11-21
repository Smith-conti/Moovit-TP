-- Real Cusco landmarks from src/data/cusco-places.json, OpenStreetMap / ODbL.
-- Does not create verified transit services or official bus stops.
begin;
update public.stops set name='Mercado de San Pedro',latitude=-13.5211485,longitude=-71.982513 where id='10000000-0000-4000-8000-000000000001' and name in ('Centro demo','Mercado de San Pedro');
update public.stops set name='Plaza San Francisco',latitude=-13.5185054,longitude=-71.9813643 where id='10000000-0000-4000-8000-000000000002' and name in ('San Blas demo','Plaza San Francisco');
update public.stops set name='Plaza de Armas',latitude=-13.5167674,longitude=-71.9787787 where id='10000000-0000-4000-8000-000000000003' and name in ('Mercado demo','Plaza de Armas');
update public.stops set name='Qorikancha',latitude=-13.5202622,longitude=-71.9751405 where id='10000000-0000-4000-8000-000000000004' and name in ('Estación demo','Qorikancha');
update public.stops set name='Plaza Limacpampa Grande',latitude=-13.5195936,longitude=-71.9736032 where id='10000000-0000-4000-8000-000000000005' and name in ('Parque Norte demo','Plaza Limacpampa Grande');
update public.stops set name='Plaza Túpac Amaru',latitude=-13.5227322,longitude=-71.9665217 where id='10000000-0000-4000-8000-000000000006' and name in ('Universidad demo','Plaza Túpac Amaru');
update public.stops set name='UNSAAC – Ciudad Universitaria',latitude=-13.5217441,longitude=-71.9586984 where id='10000000-0000-4000-8000-000000000007' and name in ('Hospital demo','UNSAAC – Ciudad Universitaria');
update public.stops set name='Hospital Regional del Cusco',latitude=-13.52352,longitude=-71.9550369 where id='10000000-0000-4000-8000-000000000008' and name in ('Terminal demo','Hospital Regional del Cusco');
update public.stops set name='Terminal Terrestre de Cusco',latitude=-13.5346044,longitude=-71.9657364 where id='10000000-0000-4000-8000-000000000009' and name in ('Plaza Sur demo','Terminal Terrestre de Cusco');
update public.stops set name='Plaza Regocijo',latitude=-13.5170891,longitude=-71.9802023 where id='10000000-0000-4000-8000-000000000010' and name in ('Jardines demo','Plaza Regocijo');
update public.stops set name='Estación Wanchaq',latitude=-13.5254376,longitude=-71.9711633 where id='10000000-0000-4000-8000-000000000011' and name in ('Mirador demo','Estación Wanchaq');
update public.stops set name='Monumento al Inca Pachacútec',latitude=-13.5317467,longitude=-71.9684199 where id='10000000-0000-4000-8000-000000000012' and name in ('Valle demo','Monumento al Inca Pachacútec');
update public.lines set name='Centro histórico' where id='20000000-0000-4000-8000-000000000001' and name in ('Conexión demo 1','Centro histórico');
update public.lines set name='Cultura y Wanchaq' where id='20000000-0000-4000-8000-000000000002' and name in ('Conexión demo 2','Cultura y Wanchaq');
update public.lines set name='Centro y Pachacútec' where id='20000000-0000-4000-8000-000000000003' and name in ('Conexión demo 3','Centro y Pachacútec');
update public.service_alerts set title='Aviso de prueba' where id='40000000-0000-4000-8000-000000000001' and title='Aviso de demostración';
commit;
