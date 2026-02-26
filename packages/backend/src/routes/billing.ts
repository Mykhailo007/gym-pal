import { Router, Request, Response } from 'express';
import Stripe from 'stripe';
import { query } from '../db';
import { config } from '../config';
import { authenticate, AuthRequest } from '../middleware/auth';
import { Subscription } from '../types';

const stripe = new Stripe(config.stripe.secretKey, { apiVersion: '2023-10-16' });

const router = Router();

router.post('/create-checkout-session', authenticate, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;
  const email = req.user!.email;

  let customerId: string;
  const [existing] = await query<Subscription>(
    'SELECT stripe_customer_id FROM subscriptions WHERE user_id = $1',
    [userId],
  );

  if (existing) {
    customerId = existing.stripe_customer_id;
  } else {
    const customer = await stripe.customers.create({ email, metadata: { userId: String(userId) } });
    customerId = customer.id;
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    payment_method_types: ['card'],
    line_items: [{ price: config.stripe.priceId, quantity: 1 }],
    mode: 'subscription',
    success_url: `${config.clientAppUrl}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${config.clientAppUrl}?cancelled=true`,
    metadata: { userId: String(userId) },
  });

  return res.json({ url: session.url, sessionId: session.id });
});

router.get('/status', authenticate, async (req: AuthRequest, res: Response) => {
  const [sub] = await query<Subscription>(
    'SELECT status, current_period_end FROM subscriptions WHERE user_id = $1',
    [req.user!.userId],
  );

  if (!sub) {
    return res.json({ active: false });
  }

  const active = sub.status === 'active' || sub.status === 'trialing';
  return res.json({ active, status: sub.status, current_period_end: sub.current_period_end });
});

router.post(
  '/webhook',
  (req: Request, _res: Response, next: any) => {
    (req as any).rawBody = req;
    next();
  },
  async (req: Request, res: Response) => {
    const sig = req.headers['stripe-signature'] as string;
    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(
        (req as any).rawBody,
        sig,
        config.stripe.webhookSecret,
      );
    } catch (err: any) {
      return res.status(400).json({ error: `Webhook error: ${err.message}` });
    }

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = parseInt(session.metadata?.userId ?? '0', 10);
        if (!userId || !session.subscription || !session.customer) break;

        const subscriptionId =
          typeof session.subscription === 'string'
            ? session.subscription
            : session.subscription.id;
        const customerId =
          typeof session.customer === 'string' ? session.customer : session.customer.id;

        const sub = await stripe.subscriptions.retrieve(subscriptionId);
        await query(
          `INSERT INTO subscriptions (user_id, stripe_customer_id, stripe_subscription_id, status, current_period_end)
             VALUES ($1, $2, $3, $4, to_timestamp($5))
             ON CONFLICT (user_id) DO UPDATE
               SET stripe_subscription_id = EXCLUDED.stripe_subscription_id,
                   stripe_customer_id     = EXCLUDED.stripe_customer_id,
                   status                 = EXCLUDED.status,
                   current_period_end     = EXCLUDED.current_period_end`,
          [userId, customerId, subscriptionId, sub.status, sub.current_period_end],
        );
        break;
      }

      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        await query(
          `UPDATE subscriptions
              SET status = $1, current_period_end = to_timestamp($2)
            WHERE stripe_subscription_id = $3`,
          [sub.status, sub.current_period_end, sub.id],
        );
        break;
      }

      default:
        break;
    }

    return res.json({ received: true });
  },
);

export default router;
