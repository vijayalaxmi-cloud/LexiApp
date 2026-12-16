import { userRepository } from './user.js';
import { customerRepository } from './customer.js';
import { productRepository } from './product.js';
import { orderRepository } from './order.js';
import { invoiceRepository } from './invoice.js';
import { taskRepository } from './task.js';
import { attachmentRepository } from './attachment.js';
export const repositories = db => ({user: userRepository(db),customer: customerRepository(db),product: productRepository(db),order: orderRepository(db),invoice: invoiceRepository(db),task: taskRepository(db),attachment: attachmentRepository(db)});
