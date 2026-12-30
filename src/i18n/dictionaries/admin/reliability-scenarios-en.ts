export const reliabilityScenariosEn = {
  'reliability.scenario.step-load.name': 'Step load',
  'reliability.scenario.step-load.description':
    'Traffic rises in three steps, each twice the one before.',
  'reliability.scenario.step-load.why':
    'Shows whether the shop keeps its speed as more people arrive gradually.',
  'reliability.scenario.step-load.step1':
    'Send browsing requests at the chosen rate for a third of the time',
  'reliability.scenario.step-load.step2': 'Double the rate for the next third',
  'reliability.scenario.step-load.step3': 'Double it again for the last third',
  'reliability.scenario.step-load.impact': 'Creates real load while it runs. Pages may slow down.',
  'reliability.scenario.spike.name': 'Traffic spike',
  'reliability.scenario.spike.description':
    'Traffic jumps to ten times the base rate at once, as in a flash sale, then drops back.',
  'reliability.scenario.spike.why':
    'A sudden jump is harder than a slow rise because nothing has time to prepare.',
  'reliability.scenario.spike.step1': 'Send requests at the chosen rate for a third of the time',
  'reliability.scenario.spike.step2': 'Jump to ten times that rate for the next third',
  'reliability.scenario.spike.step3': 'Drop back to the chosen rate for the last third',
  'reliability.scenario.spike.impact': 'Creates heavy load while it runs. Pages may slow down.',
  'reliability.scenario.soak.name': 'Soak',
  'reliability.scenario.soak.description': 'Steady traffic is kept up for a long time.',
  'reliability.scenario.soak.why':
    'Some faults only show after a long run, such as memory that keeps growing.',
  'reliability.scenario.soak.step1': 'Send requests at the chosen rate',
  'reliability.scenario.soak.step2': 'Keep the rate unchanged for the chosen time',
  'reliability.scenario.soak.step3': 'Measure errors and latency over the whole run',
  'reliability.scenario.soak.impact':
    'Creates steady load for the whole run. A few minutes is not enough to judge long-term stability.',
  'reliability.scenario.breakpoint.name': 'Breaking point',
  'reliability.scenario.breakpoint.description': 'Traffic keeps doubling until a limit is broken.',
  'reliability.scenario.breakpoint.why':
    'Shows the most the system can take, so you know when to add capacity.',
  'reliability.scenario.breakpoint.step1': 'Start at the base rate for 15 seconds',
  'reliability.scenario.breakpoint.step2':
    'Double the rate while limits still hold, up to 6 levels',
  'reliability.scenario.breakpoint.step3': 'Record the highest level that passed',
  'reliability.scenario.breakpoint.impact':
    'Pushes the system into overload on purpose, for up to 90 seconds.',
  'reliability.scenario.last-item-contention.name': 'Last items',
  'reliability.scenario.last-item-contention.description':
    'Many people order the last units at the same moment.',
  'reliability.scenario.last-item-contention.why':
    'Selling more than you hold means cancelling orders and apologising to customers.',
  'reliability.scenario.last-item-contention.step1': 'Find a product with little stock left',
  'reliability.scenario.last-item-contention.step2': 'Create ten more buyers than there are units',
  'reliability.scenario.last-item-contention.step3':
    'Let them all order at once and count the orders',
  'reliability.scenario.last-item-contention.impact':
    'Sells out one test product and creates test orders.',
  'reliability.scenario.duplicate-checkout.name': 'Double checkout',
  'reliability.scenario.duplicate-checkout.description':
    'One customer submits the same order ten times at once.',
  'reliability.scenario.duplicate-checkout.why':
    'Fast clicks or a weak connection must not create several orders.',
  'reliability.scenario.duplicate-checkout.step1': 'Create a customer and a cart',
  'reliability.scenario.duplicate-checkout.step2': 'Send the same order request ten times at once',
  'reliability.scenario.duplicate-checkout.step3': 'Count the different orders created',
  'reliability.scenario.duplicate-checkout.impact': 'Creates one test customer and one test order.',
  'reliability.scenario.duplicate-webhook.name': 'Repeated payment notice',
  'reliability.scenario.duplicate-webhook.description':
    'The payment gateway reports "paid" ten times for one order.',
  'reliability.scenario.duplicate-webhook.why':
    'Gateways can repeat a notice. The money must be recorded once.',
  'reliability.scenario.duplicate-webhook.step1': 'Create a test order',
  'reliability.scenario.duplicate-webhook.step2': 'Send the same valid notice ten times at once',
  'reliability.scenario.duplicate-webhook.step3':
    'Compare the recorded amount with the order total',
  'reliability.scenario.duplicate-webhook.impact': 'Creates one paid test order.',
  'reliability.scenario.memory-pressure.name': 'Memory pressure',
  'reliability.scenario.memory-pressure.description':
    'The chosen services have their memory filled close to the limit.',
  'reliability.scenario.memory-pressure.why':
    'Close to the memory limit it must keep serving and must not die.',
  'reliability.scenario.memory-pressure.step1':
    'Fill the memory of the chosen services up to the chosen level',
  'reliability.scenario.memory-pressure.step2': 'Send browsing requests meanwhile',
  'reliability.scenario.memory-pressure.step3': 'Release the memory and measure again',
  'reliability.scenario.memory-pressure.impact':
    'The chosen services may slow down while their memory is filled.',
  'reliability.scenario.memory-exhaustion.name': 'Out of memory',
  'reliability.scenario.memory-exhaustion.description':
    'The chosen services ask for more memory than allowed and the system kills them.',
  'reliability.scenario.memory-exhaustion.why':
    'When killed for memory, a service must start again without anyone stepping in.',
  'reliability.scenario.memory-exhaustion.step1':
    'Make the chosen services take more memory than their limit',
  'reliability.scenario.memory-exhaustion.step2': 'Wait for the system to kill them',
  'reliability.scenario.memory-exhaustion.step3': 'Measure the time until browsing works again',
  'reliability.scenario.memory-exhaustion.impact':
    'The chosen services really stop. What they handle is unavailable until they are back.',
  'reliability.scenario.cpu-saturation.name': 'CPU saturation',
  'reliability.scenario.cpu-saturation.description':
    'Busy loops take the CPU of the chosen services while customers keep browsing.',
  'reliability.scenario.cpu-saturation.why':
    'Shows whether customers are still served when the CPU is full.',
  'reliability.scenario.cpu-saturation.step1':
    'Take the CPU of the chosen services for the chosen time',
  'reliability.scenario.cpu-saturation.step2': 'Send browsing requests meanwhile',
  'reliability.scenario.cpu-saturation.step3': 'Stop the loop and measure again',
  'reliability.scenario.cpu-saturation.impact':
    'Requests handled by the chosen services may slow down or fail while it runs.',
  'reliability.scenario.zero-downtime-deploy.name': 'Zero-downtime deploy',
  'reliability.scenario.zero-downtime-deploy.description':
    'A new version replaces the old one while customers are browsing.',
  'reliability.scenario.zero-downtime-deploy.why':
    'Customers should not notice that the system was updated.',
  'reliability.scenario.zero-downtime-deploy.step1': 'Send browsing requests without a break',
  'reliability.scenario.zero-downtime-deploy.step2': 'Run the release command',
  'reliability.scenario.zero-downtime-deploy.step3': 'Count failed requests from start to finish',
  'reliability.scenario.zero-downtime-deploy.impact':
    'Replaces every running instance with the new version.',
  'reliability.scenario.redeploy-under-pressure.name': 'Redeploy while saturated',
  'reliability.scenario.redeploy-under-pressure.description':
    'The catalog service is replaced while its CPU and memory are strained.',
  'reliability.scenario.redeploy-under-pressure.why':
    'Urgent fixes often ship exactly when the system is weak.',
  'reliability.scenario.redeploy-under-pressure.step1':
    'Strain the CPU and hold 120 MB more memory',
  'reliability.scenario.redeploy-under-pressure.step2': 'Create the catalog service again',
  'reliability.scenario.redeploy-under-pressure.step3':
    'Work out the downtime from failed requests',
  'reliability.scenario.redeploy-under-pressure.impact':
    'The catalog service is replaced. Customers may see errors for up to tens of seconds.',
  'reliability.scenario.graceful-shutdown.name': 'Graceful shutdown',
  'reliability.scenario.graceful-shutdown.description':
    'The service restarts while 10 requests are still being handled.',
  'reliability.scenario.graceful-shutdown.why':
    'Customers in the middle of something must not be cut off.',
  'reliability.scenario.graceful-shutdown.step1':
    'Slow the catalog down to keep 10 requests in flight',
  'reliability.scenario.graceful-shutdown.step2': 'Restart it with 20 seconds to finish its work',
  'reliability.scenario.graceful-shutdown.step3': 'Count the requests that were answered in full',
  'reliability.scenario.graceful-shutdown.impact':
    'The catalog service restarts, with a short interruption.',
  'reliability.scenario.cold-start.name': 'Cold start',
  'reliability.scenario.cold-start.description':
    'The catalog service restarts and the time until it is usable is measured.',
  'reliability.scenario.cold-start.why': 'This time sets how long every incident or release lasts.',
  'reliability.scenario.cold-start.step1': 'Restart the catalog service',
  'reliability.scenario.cold-start.step2': 'Measure the time until it answers 5 times in a row',
  'reliability.scenario.cold-start.step3': 'Send a short burst of requests to confirm',
  'reliability.scenario.cold-start.impact':
    'The catalog service restarts, with a short interruption.',
  'reliability.scenario.migration-rerun.name': 'Migration rerun',
  'reliability.scenario.migration-rerun.description':
    'Every database structure change is applied again while customers browse.',
  'reliability.scenario.migration-rerun.why':
    'A release cut off halfway must be safe to run again.',
  'reliability.scenario.migration-rerun.step1': 'Run every migration again',
  'reliability.scenario.migration-rerun.step2': 'Send browsing requests meanwhile',
  'reliability.scenario.migration-rerun.step3': 'Check that the command ends without an error',
  'reliability.scenario.migration-rerun.impact': 'Tables may be locked for a short time.',
  'reliability.scenario.bad-release-rollback.name': 'Bad release rollback',
  'reliability.scenario.bad-release-rollback.description':
    'A version that never becomes ready is released.',
  'reliability.scenario.bad-release-rollback.why':
    'A broken version must not replace one that works.',
  'reliability.scenario.bad-release-rollback.step1': 'Release a version that never becomes ready',
  'reliability.scenario.bad-release-rollback.step2':
    'Check that customers still get the old version',
  'reliability.scenario.bad-release-rollback.step3': 'Undo the release and check again',
  'reliability.scenario.bad-release-rollback.impact':
    'Releases a version that is broken on purpose.',
  'reliability.scenario.hpa-scale-out.name': 'Autoscaling',
  'reliability.scenario.hpa-scale-out.description':
    'Under heavy load the number of instances must grow.',
  'reliability.scenario.hpa-scale-out.why':
    'The system must add capacity by itself when it gets busy.',
  'reliability.scenario.hpa-scale-out.step1': 'Count the instances that are ready',
  'reliability.scenario.hpa-scale-out.step2': 'Send heavy traffic until instances are added',
  'reliability.scenario.hpa-scale-out.step3': 'Compare the count and measure failed requests',
  'reliability.scenario.hpa-scale-out.impact':
    'Creates heavy load so that instances have to be added.',
  'reliability.scenario.node-drain.name': 'Node drain',
  'reliability.scenario.node-drain.description':
    'One machine is taken out of the cluster, as in maintenance.',
  'reliability.scenario.node-drain.why':
    'Maintaining one machine must not cause errors for customers.',
  'reliability.scenario.node-drain.step1': 'Send browsing requests without a break',
  'reliability.scenario.node-drain.step2': 'Move every instance off one machine',
  'reliability.scenario.node-drain.step3': 'Wait for the instances to return on other machines',
  'reliability.scenario.node-drain.impact': 'Takes one machine out of the cluster.',
  'reliability.scenario.service-kill.name': 'Service crash',
  'reliability.scenario.service-kill.description':
    'One instance of each chosen service is killed while customers are browsing.',
  'reliability.scenario.service-kill.why':
    'Another instance must take over, and the dead one must come back.',
  'reliability.scenario.service-kill.step1': 'Kill one instance of each chosen service',
  'reliability.scenario.service-kill.step2':
    'Send browsing requests for 5 seconds while it is dead',
  'reliability.scenario.service-kill.step3': 'Start it again and measure the recovery time',
  'reliability.scenario.service-kill.impact':
    'One instance of each chosen service stops. A service with a single instance is unavailable until it is back.',
  'reliability.scenario.process-crash-loop.name': 'Repeated crashes',
  'reliability.scenario.process-crash-loop.description':
    'The chosen services crash three times in a row.',
  'reliability.scenario.process-crash-loop.why':
    'Coming back once is not enough. It must come back every time.',
  'reliability.scenario.process-crash-loop.step1': 'Make the chosen services exit',
  'reliability.scenario.process-crash-loop.step2':
    'Wait for them to return and repeat, 3 times in total',
  'reliability.scenario.process-crash-loop.step3': 'Judge the slowest recovery',
  'reliability.scenario.process-crash-loop.impact':
    'The chosen services crash 3 times and are unavailable in between.',
  'reliability.scenario.database-outage.name': 'Database outage',
  'reliability.scenario.database-outage.description':
    'The PostgreSQL database stops and starts again.',
  'reliability.scenario.database-outage.why':
    'Almost everything needs the database. This shows whether the system reconnects by itself.',
  'reliability.scenario.database-outage.step1': 'Stop PostgreSQL',
  'reliability.scenario.database-outage.step2':
    'Check that browsing answers clearly instead of hanging',
  'reliability.scenario.database-outage.step3': 'Start it again and measure the recovery time',
  'reliability.scenario.database-outage.impact':
    'The database really stops. The shop and the back office stop working, and this page may show old data.',
  'reliability.scenario.redis-outage.name': 'Cache outage',
  'reliability.scenario.redis-outage.description':
    'Redis, which holds sign-in sessions and carts, stops and starts again.',
  'reliability.scenario.redis-outage.why':
    'Sign-in and carts must fail clearly while browsing keeps working.',
  'reliability.scenario.redis-outage.step1': 'Check that sign-in and the cart work',
  'reliability.scenario.redis-outage.step2': 'Stop Redis and send browsing requests for 10 seconds',
  'reliability.scenario.redis-outage.step3': 'Start it again and wait for sign-in and the cart',
  'reliability.scenario.redis-outage.impact':
    'Customers cannot sign in or use the cart during the test.',
  'reliability.scenario.broker-outage.name': 'Message broker outage',
  'reliability.scenario.broker-outage.description':
    'Redpanda, which carries events between services, stops and starts again.',
  'reliability.scenario.broker-outage.why':
    'Customers must still be able to order, and events must be delivered later.',
  'reliability.scenario.broker-outage.step1': 'Stop Redpanda',
  'reliability.scenario.broker-outage.step2': 'Place an order and check that its event is kept',
  'reliability.scenario.broker-outage.step3': 'Start it again and wait until every event is sent',
  'reliability.scenario.broker-outage.impact':
    'Notifications and bookkeeping are delayed during the test.',
  'reliability.scenario.mongo-outage.name': 'Document store outage',
  'reliability.scenario.mongo-outage.description':
    'MongoDB, which holds product details and delivery history, stops and starts again.',
  'reliability.scenario.mongo-outage.why':
    'The system must reconnect by itself once MongoDB is back.',
  'reliability.scenario.mongo-outage.step1': 'Stop MongoDB',
  'reliability.scenario.mongo-outage.step2':
    'Check that browsing answers clearly instead of hanging',
  'reliability.scenario.mongo-outage.step3': 'Start it again and measure the recovery time',
  'reliability.scenario.mongo-outage.impact': 'Customers cannot browse during the test.',
  'reliability.scenario.search-outage.name': 'Search outage',
  'reliability.scenario.search-outage.description': 'OpenSearch stops and starts again.',
  'reliability.scenario.search-outage.why':
    'With OpenSearch down, customers must still be able to browse and search.',
  'reliability.scenario.search-outage.step1':
    'Stop OpenSearch and send browsing requests for 10 seconds',
  'reliability.scenario.search-outage.step2': 'Search for a product while it is down',
  'reliability.scenario.search-outage.step3': 'Start it again and wait until it serves search',
  'reliability.scenario.search-outage.impact': 'Search uses a slower fallback during the test.',
  'reliability.scenario.payment-outage.name': 'Payment service outage',
  'reliability.scenario.payment-outage.description': 'The payment service stops and starts again.',
  'reliability.scenario.payment-outage.why':
    'Customers must still be able to browse, and ordering must work again afterwards.',
  'reliability.scenario.payment-outage.step1':
    'Stop the payment service and send browsing requests for 10 seconds',
  'reliability.scenario.payment-outage.step2': 'Place an order, which must be refused clearly',
  'reliability.scenario.payment-outage.step3':
    'Start it again and place a test order within 60 seconds',
  'reliability.scenario.payment-outage.impact': 'Customers cannot order or pay during the test.',
  'reliability.scenario.inventory-outage.name': 'Inventory service outage',
  'reliability.scenario.inventory-outage.description':
    'The inventory service stops and starts again.',
  'reliability.scenario.inventory-outage.why':
    'Without stock reservations nobody can order, so it must recover quickly.',
  'reliability.scenario.inventory-outage.step1':
    'Stop the inventory service and send browsing requests for 10 seconds',
  'reliability.scenario.inventory-outage.step2': 'Place an order, which must be refused clearly',
  'reliability.scenario.inventory-outage.step3':
    'Start it again and place a test order within 60 seconds',
  'reliability.scenario.inventory-outage.impact': 'Customers cannot order during the test.',
  'reliability.scenario.slow-dependency.name': 'Slow dependency',
  'reliability.scenario.slow-dependency.description': 'The catalog service answers late.',
  'reliability.scenario.slow-dependency.why': 'One slow part must not slow down the whole system.',
  'reliability.scenario.slow-dependency.step1': 'Slow the catalog down by the chosen delay',
  'reliability.scenario.slow-dependency.step2':
    'Meanwhile measure a route that does not need the catalog',
  'reliability.scenario.slow-dependency.step3': 'Remove the delay and check again',
  'reliability.scenario.slow-dependency.impact':
    'Browsing is slower by the chosen delay for a short time.',
  'reliability.scenario.error-burst.name': 'Error burst',
  'reliability.scenario.error-burst.description':
    'The catalog service returns an error for part of its requests.',
  'reliability.scenario.error-burst.why':
    'Once the cause is gone, the system must be back to normal at once.',
  'reliability.scenario.error-burst.step1': 'Make the catalog fail the chosen share of requests',
  'reliability.scenario.error-burst.step2': 'Send browsing requests for 10 seconds',
  'reliability.scenario.error-burst.step3': 'Remove the fault and measure the recovery time',
  'reliability.scenario.error-burst.impact':
    'The chosen share of browsing requests fails for a short time.',
  'reliability.scenario.backup-restore.name': 'Backup and restore',
  'reliability.scenario.backup-restore.description':
    'The database is backed up, restored into a new one and compared.',
  'reliability.scenario.backup-restore.why':
    'A backup is only worth something if it can be restored.',
  'reliability.scenario.backup-restore.step1': 'Back up the whole database',
  'reliability.scenario.backup-restore.step2': 'Restore it into a temporary database',
  'reliability.scenario.backup-restore.step3':
    'Compare row counts and delete the temporary database',
  'reliability.scenario.backup-restore.impact':
    'Reads the whole database once. The original data is not changed. Only row counts are compared, not the content of each row.',
  'reliability.scenario.forged-webhook.name': 'Forged payment notice',
  'reliability.scenario.forged-webhook.description':
    'An attacker sends a "paid" notice with a wrong signature.',
  'reliability.scenario.forged-webhook.why':
    'If it is accepted, the attacker gets goods without paying.',
  'reliability.scenario.forged-webhook.step1': 'Create a test order',
  'reliability.scenario.forged-webhook.step2': 'Send 10 payment notices with a wrong signature',
  'reliability.scenario.forged-webhook.step3':
    'Check that all were refused and the order is still unpaid',
  'reliability.scenario.forged-webhook.impact': 'Creates one unpaid test order.',
  'reliability.scenario.forged-tokens.name': 'Forged tokens',
  'reliability.scenario.forged-tokens.description':
    'The staff order list is requested with 20 forged access tokens.',
  'reliability.scenario.forged-tokens.why': 'Outsiders must not be able to read customer orders.',
  'reliability.scenario.forged-tokens.step1': 'Create 20 forged tokens',
  'reliability.scenario.forged-tokens.step2':
    'Request the staff order list with all of them at once',
  'reliability.scenario.forged-tokens.step3': 'Count how many were refused',
  'reliability.scenario.forged-tokens.impact': 'Nothing is stopped.',
  'reliability.scenario.oversized-body.name': 'Oversized request',
  'reliability.scenario.oversized-body.description': 'A sign-in request of 5 MB is sent.',
  'reliability.scenario.oversized-body.why':
    'Requests that are too large must be stopped early so they do not waste resources.',
  'reliability.scenario.oversized-body.step1': 'Send 5 MB to the sign-in route',
  'reliability.scenario.oversized-body.step2': 'Check the answer code',
  'reliability.scenario.oversized-body.step3':
    'Send browsing requests to confirm nothing else was affected',
  'reliability.scenario.oversized-body.impact': 'Nothing is stopped.',
  'reliability.scenario.slow-clients.name': 'Slow clients',
  'reliability.scenario.slow-clients.description':
    '100 clients open a connection but never finish their request.',
  'reliability.scenario.slow-clients.why':
    'Holding connections open is the cheapest way to take the place of real customers.',
  'reliability.scenario.slow-clients.step1': 'Open 100 connections and send only part of a request',
  'reliability.scenario.slow-clients.step2': 'Send normal browsing requests for 5 seconds',
  'reliability.scenario.slow-clients.step3':
    'Count the stalled connections closed within 15 seconds',
  'reliability.scenario.slow-clients.impact': 'Takes 100 connections for up to 15 seconds.',
  'reliability.scenario.workload-image-burst.name': 'Heavy image worker burst',
  'reliability.scenario.workload-image-burst.description':
    'Submits a burst of synthetic PNG resize jobs to the isolated workload lab while customers keep browsing.',
  'reliability.scenario.workload-image-burst.why':
    'Proves that heavy image processing in a separate worker does not slow down or break customer browsing.',
  'reliability.scenario.workload-image-burst.step1':
    'Send 8 synthetic PNG resize jobs to the isolated workload lab',
  'reliability.scenario.workload-image-burst.step2':
    'Send normal catalog browsing requests at the same time',
  'reliability.scenario.workload-image-burst.step3':
    'Wait for every job to finish and check browsing latency and errors',
  'reliability.scenario.workload-image-burst.impact':
    'Runs CPU and memory work only in the isolated workload-lab deployment (dev/staging only).',
  'reliability.scenario.workload-queue-backpressure.name': 'Queue overload backpressure',
  'reliability.scenario.workload-queue-backpressure.description':
    'Pushes more heavy jobs than the bounded workload-lab queue can hold while customers keep browsing.',
  'reliability.scenario.workload-queue-backpressure.why':
    'When a queue fills up, the system must reject extra work clearly with 503 instead of crashing or slowing the shop.',
  'reliability.scenario.workload-queue-backpressure.step1':
    'Submit more buffered aggregation jobs than the queue capacity',
  'reliability.scenario.workload-queue-backpressure.step2':
    'Check that excess jobs return 503 instead of 500 errors',
  'reliability.scenario.workload-queue-backpressure.step3':
    'Wait for the queue to drain to 0 while verifying browsing stays healthy',
  'reliability.scenario.workload-queue-backpressure.impact':
    'Saturates only the isolated workload-lab queue (dev/staging only).',
} as const
