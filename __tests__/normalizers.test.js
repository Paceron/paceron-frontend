import {
  toUserModel, toRegisterPayload, toUpdatePayload, toTeamModel, toCreateTeamPayload, toUpdateTeamPayload, toAddressPayload,
  toGroupModel, toCreateGroupPayload, toUpdateGroupPayload, toInvitationModel, toInvitePayload, toTierModel,
  toCreatePreferencePayload, toPreferenceResponseModel, toProcessPaymentPayload, toPaymentModel, toSubscriptionModel,
  toTeamSearchResultModel, toJoinRequestModel, mergeSessionExercises,
  toGroupAssignmentModel, toAggregatedAssignmentModel, toAssignmentPayload, KEEP_CURRENT_SESSION,
  toSessionInstanceModel,
  toTrainingPlanModel, toCreateTrainingPlanPayload, toStampPayload, toBulkAssignPayload,
  toRunnerSessionModel, toSessionFeedbackModel, toSessionFeedbackListModel, buildSessionReviewModel,
  toRunnerSessionStartPayload, toFeedbackEditPayload,
  toTeamSubscriptionModel, toTeamSubscriptionsListModel, toTeamConfigurationModel,
  toSessionMessageModel, toSessionMessagePayload,
  toExerciseModel, toCreateExercisePayload,
  toCompetitionModel, toCompetitionDetailModel, toCompetitionAttemptListModel, toCreateCompetitionPayload,
} from '../services/normalizers.js';

describe('toUserModel', () => {
  test('maps snake_case fields to camelCase', () => {
    const dto = {
      user_id: 3, name: 'pepe', surname: 'lota', email: 'pepa@lota.com',
      dni: '33703637', birth_date: '01/01/1988', status: 'active', phone_contact: '111',
    };
    expect(toUserModel(dto)).toEqual(
      expect.objectContaining({
        userId: 3, name: 'pepe', surname: 'lota', email: 'pepa@lota.com',
        dni: '33703637', birthDate: '01/01/1988', status: 'active', phoneContact: '111',
      }),
    );
  });

  test('returns null for falsy dto', () => {
    expect(toUserModel(null)).toBeNull();
    expect(toUserModel(undefined)).toBeNull();
  });

  test('tolerates absent fields (sparse response)', () => {
    const dto = { user_id: 3, name: 'pepe', email: 'a@b.com' };
    const model = toUserModel(dto);
    expect(model.userId).toBe(3);
    expect(model.city).toBeUndefined();
    expect(model.street).toBeUndefined();
  });

  test('mapea photo_url, null si no viene', () => {
    expect(toUserModel({ user_id: 1, photo_url: 'https://x.com/p.jpg?v=123' }).photoUrl).toBe('https://x.com/p.jpg?v=123');
    expect(toUserModel({ user_id: 1 }).photoUrl).toBeNull();
  });

  test('maps default_theme and allow_team_invitations', () => {
    const dto = { user_id: 1, name: 'A', surname: 'B', default_theme: 'light', allow_team_invitations: false };
    const model = toUserModel(dto);
    expect(model.defaultTheme).toBe('light');
    expect(model.allowTeamInvitations).toBe(false);
  });

  test('does not expose the legacy bank alias in the frontend user model', () => {
    const model = toUserModel({ user_id: 1, bank_alias: 'alias.legacy' });
    expect(model).not.toHaveProperty('bankAlias');
  });

  test('defaults allowTeamInvitations to true when absent', () => {
    const dto = { user_id: 1, name: 'A', surname: 'B' };
    expect(toUserModel(dto).allowTeamInvitations).toBe(true);
  });
});

describe('toUpdatePayload — default_theme / allow_team_invitations', () => {
  const BASE_FORM = { firstName: 'A', lastName: 'B', dni: '1', birthDate: '01/01/2000', email: 'a@b.com' };

  test('incluye default_theme cuando viene', () => {
    const payload = toUpdatePayload({ ...BASE_FORM, defaultTheme: 'light' });
    expect(payload.default_theme).toBe('light');
  });

  test('omite default_theme si no viene', () => {
    const payload = toUpdatePayload(BASE_FORM);
    expect(payload.default_theme).toBeUndefined();
  });

  test('incluye allow_team_invitations cuando viene (incluso false)', () => {
    const payload = toUpdatePayload({ ...BASE_FORM, allowTeamInvitations: false });
    expect(payload.allow_team_invitations).toBe(false);
  });

  test('omite allow_team_invitations si es undefined', () => {
    const payload = toUpdatePayload(BASE_FORM);
    expect(payload.allow_team_invitations).toBeUndefined();
  });

  test('omits bank_alias from profile update payloads', () => {
    const payload = toUpdatePayload({ ...BASE_FORM, bankAlias: 'alias.legacy' });
    expect(payload).not.toHaveProperty('bank_alias');
  });

  test('manda lat/lng cuando son números finitos, incluso 0', () => {
    const payload = toUpdatePayload({ ...BASE_FORM, lat: 0, lng: -58.38 });
    expect(payload.lat).toBe(0);
    expect(payload.lng).toBe(-58.38);
  });

  // A diferencia de toRegisterPayload (que omite lat/lng si no vienen), acá
  // siempre van explícitos -- es un PUT con el set completo, no un alta.
  // Si el usuario borró la ubicación elegida, hay que mandar null para
  // limpiarla de verdad, no simplemente omitir el campo.
  test('manda lat/lng como null (no los omite) cuando no vienen', () => {
    const payload = toUpdatePayload(BASE_FORM);
    expect(payload.lat).toBeNull();
    expect(payload.lng).toBeNull();
  });
});

describe('toRegisterPayload', () => {
  const base = {
    firstName: 'pepe', lastName: 'lota', email: 'a@b.com',
    password: 'secret123', dni: '33703637',
  };

  test('maps required fields to snake_case', () => {
    const out = toRegisterPayload({ ...base, birthDate: '01/01/1988' });
    expect(out).toEqual({
      name: 'pepe', surname: 'lota', email: 'a@b.com',
      password: 'secret123', dni: '33703637', birth_date: '01/01/1988',
    });
  });

  test('converts ISO birthDate (web input) to DD/MM/YYYY', () => {
    const out = toRegisterPayload({ ...base, birthDate: '1988-01-01' });
    expect(out.birth_date).toBe('01/01/1988');
  });

  test('includes only non-empty optional fields', () => {
    const out = toRegisterPayload({
      ...base, birthDate: '01/01/1988',
      country: 'AR', province: '', city: '  ', phoneContact: '111',
    });
    expect(out.country).toBe('AR');
    expect(out.phone_contact).toBe('111');
    expect(out).not.toHaveProperty('province');
    expect(out).not.toHaveProperty('city');
  });

  test('includes lat/lng when they are finite numbers, including 0', () => {
    const out = toRegisterPayload({ ...base, birthDate: '01/01/1988', lat: 0, lng: -58.38 });
    expect(out.lat).toBe(0);
    expect(out.lng).toBe(-58.38);
  });

  test('omits lat/lng when not provided', () => {
    const out = toRegisterPayload({ ...base, birthDate: '01/01/1988' });
    expect(out).not.toHaveProperty('lat');
    expect(out).not.toHaveProperty('lng');
  });
});

describe('toTeamModel', () => {
  test('maps snake_case fields to camelCase and coerces id to string', () => {
    const dto = {
      id: 1, name: 'Corredores del Sur', description: 'desc', level: 'amateur',
      max_members: 20, owner_id: 7, requirements: 'req', status: 'activo',
      country: 'ARG', province: 'BA', city: 'La Plata', street: null, number: null,
      show_groups_to_runners: true, membership_fee: 25000, can_receive_payments: true,
      created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-02T00:00:00.000Z',
    };
    expect(toTeamModel(dto)).toEqual({
      id: '1', name: 'Corredores del Sur', description: 'desc', level: 'amateur',
      maxMembers: 20, ownerId: 7, requirements: 'req', status: 'activo',
      country: 'ARG', province: 'BA', city: 'La Plata', street: null, number: null,
      lat: null, lng: null,
      showGroupsToRunners: true, visible: true, isPublic: true,
      createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z',
      iconUrl: null, membershipFee: 25000, canReceivePayments: true,
    });
  });

  test('defaults showGroupsToRunners to false when the backend omits it', () => {
    const dto = { id: 1, name: 'X', max_members: 10, owner_id: 7 };
    expect(toTeamModel(dto).showGroupsToRunners).toBe(false);
  });

  // Un equipo sin cuota tiene que quedar en 0 y no en undefined: la UI decide
  // "gratis vs. pago" con `membershipFee > 0`, y undefined significa otra cosa
  // en el fan-out de precios (ver hooks/use-team-fees.js: "todavía no sé").
  test('membershipFee cae a 0 cuando el backend lo omite', () => {
    expect(toTeamModel({ id: 1, name: 'X', max_members: 10, owner_id: 7 }).membershipFee).toBe(0);
  });

  test('returns null for falsy dto', () => {
    expect(toTeamModel(null)).toBeNull();
    expect(toTeamModel(undefined)).toBeNull();
  });

  test('mapea icon_url, null si no viene', () => {
    expect(toTeamModel({ id: 1, icon_url: 'https://x.com/i.jpg?v=123' }).iconUrl).toBe('https://x.com/i.jpg?v=123');
    expect(toTeamModel({ id: 1 }).iconUrl).toBeNull();
  });
});

describe('toCreateTeamPayload', () => {
  test('maps required fields to snake_case', () => {
    const out = toCreateTeamPayload({ name: 'Corredores del Sur', maxMembers: 20, ownerId: 7 });
    expect(out).toEqual({ name: 'Corredores del Sur', max_members: 20, owner_id: 7, create_default_group: true });
  });

  test('includes only non-empty optional fields', () => {
    const out = toCreateTeamPayload({
      name: 'Corredores del Sur', maxMembers: 20, ownerId: 7,
      description: 'desc', level: '', requirements: '  ',
    });
    expect(out.description).toBe('desc');
    expect(out).not.toHaveProperty('level');
    expect(out).not.toHaveProperty('requirements');
  });

  // El 0 es el caso delicado: el whitelist genérico de campos opcionales
  // descarta lo falsy, y un 0 descartado convertiría "equipo gratis" en
  // "no mandes el campo" — que al editar significa "dejalo como estaba".
  test('manda membership_fee 0 (equipo gratis), no lo descarta por falsy', () => {
    const out = toCreateTeamPayload({ name: 'X', maxMembers: 10, ownerId: 7, membershipFee: 0 });
    expect(out.membership_fee).toBe(0);
  });

  test('manda membership_fee cuando hay monto, coaccionado a número', () => {
    const out = toCreateTeamPayload({ name: 'X', maxMembers: 10, ownerId: 7, membershipFee: '25000' });
    expect(out.membership_fee).toBe(25000);
  });

  test('omite membership_fee cuando no viene o viene vacío', () => {
    expect(toCreateTeamPayload({ name: 'X', maxMembers: 10, ownerId: 7 })).not.toHaveProperty('membership_fee');
    expect(toCreateTeamPayload({ name: 'X', maxMembers: 10, ownerId: 7, membershipFee: '' })).not.toHaveProperty('membership_fee');
  });
});

describe('toUpdateTeamPayload', () => {
  test('manda membership_fee 0 al editar (pasar un equipo pago a gratis)', () => {
    expect(toUpdateTeamPayload({ name: 'X', membershipFee: 0 }).membership_fee).toBe(0);
  });

  test('omite membership_fee cuando el form lo deja vacío (no toca el valor actual)', () => {
    expect(toUpdateTeamPayload({ name: 'X', membershipFee: '' })).not.toHaveProperty('membership_fee');
    expect(toUpdateTeamPayload({ name: 'X' })).not.toHaveProperty('membership_fee');
  });

  test('includes only non-empty fields known to the backend', () => {
    const out = toUpdateTeamPayload({ name: 'Nuevo nombre', description: 'Nueva descripción', maxMembers: 15 });
    expect(out).toEqual({ name: 'Nuevo nombre', description: 'Nueva descripción', max_members: 15 });
  });

  test('includes showGroupsToRunners as show_groups_to_runners and drops fields the backend does not support (photoUri)', () => {
    const out = toUpdateTeamPayload({ name: 'X', showGroupsToRunners: true, photoUri: 'file://foo.jpg' });
    expect(out).toEqual({ name: 'X', show_groups_to_runners: true });
  });

  test('includes showGroupsToRunners even when explicitly false', () => {
    const out = toUpdateTeamPayload({ name: 'X', showGroupsToRunners: false });
    expect(out).toEqual({ name: 'X', show_groups_to_runners: false });
  });

  test('omits show_groups_to_runners when showGroupsToRunners is not provided', () => {
    const out = toUpdateTeamPayload({ name: 'X' });
    expect(out).not.toHaveProperty('show_groups_to_runners');
  });

  test('includes visible and isPublic when provided', () => {
    const out = toUpdateTeamPayload({ name: 'X', visible: false, isPublic: true });
    expect(out).toEqual({ name: 'X', visible: false, is_public: true });
  });

  test('includes visible/isPublic even when explicitly false', () => {
    const out = toUpdateTeamPayload({ name: 'X', visible: false, isPublic: false });
    expect(out).toEqual({ name: 'X', visible: false, is_public: false });
  });

  test('omits visible/isPublic when not provided', () => {
    const out = toUpdateTeamPayload({ name: 'X' });
    expect(out).not.toHaveProperty('visible');
    expect(out).not.toHaveProperty('is_public');
  });
});

describe('toAddressPayload', () => {
  test('includes only non-empty location fields', () => {
    const out = toAddressPayload({ country: 'ARG', province: 'MZ', city: 'Mendoza Capital' });
    expect(out).toEqual({ country: 'ARG', province: 'MZ', city: 'Mendoza Capital' });
  });

  test('omits empty fields', () => {
    const out = toAddressPayload({ country: 'ARG', province: '', city: '  ' });
    expect(out).toEqual({ country: 'ARG' });
  });

  test('includes lat/lng when they are finite numbers, including 0', () => {
    const out = toAddressPayload({ country: 'ARG', lat: 0, lng: -64.18 });
    expect(out).toEqual({ country: 'ARG', lat: 0, lng: -64.18 });
  });

  test('omits lat/lng when not provided', () => {
    const out = toAddressPayload({ country: 'ARG' });
    expect(out).not.toHaveProperty('lat');
    expect(out).not.toHaveProperty('lng');
  });
});

describe('toTeamSearchResultModel', () => {
  test('maps search result fields to camelCase and coerces id to string', () => {
    const dto = {
      id: 1, name: 'Corredores del Sur', level: 'amateur',
      max_members: 20, member_count: 12, owner_name: 'Ana Trainer',
      is_public: true, country: 'ARG', province: 'BA', city: 'La Plata',
      icon_url: 'https://x.com/i.jpg',
    };
    expect(toTeamSearchResultModel(dto)).toEqual({
      id: '1', name: 'Corredores del Sur', level: 'amateur',
      maxMembers: 20, memberCount: 12, ownerName: 'Ana Trainer',
      isPublic: true, membershipFee: null, canReceivePayments: null,
      country: 'ARG', province: 'BA', city: 'La Plata',
      iconUrl: 'https://x.com/i.jpg',
    });
  });

  test('defaults optional fields to null/0 when absent', () => {
    const dto = { id: 2, name: 'Team X', max_members: 15, is_public: false };
    const model = toTeamSearchResultModel(dto);
    expect(model.level).toBeNull();
    expect(model.memberCount).toBe(0);
    expect(model.ownerName).toBeNull();
    expect(model.country).toBeNull();
    expect(model.isPublic).toBe(false);
  });

  test('returns null for falsy dto', () => {
    expect(toTeamSearchResultModel(null)).toBeNull();
    expect(toTeamSearchResultModel(undefined)).toBeNull();
  });
});

describe('toJoinRequestModel', () => {
  test('maps join request fields to camelCase and coerces ids to string', () => {
    const dto = {
      id: 10, team_id: 1, team_name: 'Corredores del Sur',
      runner_id: 5, runner_name: 'Pepe Lota',
      status: 'pending', created_at: '2026-09-01T00:00:00.000Z',
    };
    expect(toJoinRequestModel(dto)).toEqual({
      id: '10', teamId: '1', teamName: 'Corredores del Sur',
      runnerId: 5, runnerName: 'Pepe Lota',
      status: 'pending', createdAt: '2026-09-01T00:00:00.000Z',
    });
  });

  test('defaults teamName/runnerName to null when absent', () => {
    const dto = { id: 11, team_id: 1, runner_id: 5, status: 'pending', created_at: '2026-09-01T00:00:00.000Z' };
    const model = toJoinRequestModel(dto);
    expect(model.teamName).toBeNull();
    expect(model.runnerName).toBeNull();
  });

  test('returns null for falsy dto', () => {
    expect(toJoinRequestModel(null)).toBeNull();
    expect(toJoinRequestModel(undefined)).toBeNull();
  });
});

describe('toGroupModel', () => {
  test('maps snake_case fields to camelCase, coerces ids to string, is_main to isDefault', () => {
    const dto = {
      id: 5, team_id: 1, name: 'General', description: null, is_main: true,
      created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
    };
    expect(toGroupModel(dto)).toEqual({
      id: '5', teamId: '1', name: 'General', description: null, isDefault: true,
      createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
    });
  });

  test('defaults isDefault to false when is_main is omitted', () => {
    const dto = { id: 6, team_id: 1, name: 'Avanzados' };
    expect(toGroupModel(dto).isDefault).toBe(false);
  });

  test('returns null for falsy dto', () => {
    expect(toGroupModel(null)).toBeNull();
    expect(toGroupModel(undefined)).toBeNull();
  });
});

describe('toCreateGroupPayload', () => {
  test('maps team_id and name, includes description only if present', () => {
    expect(toCreateGroupPayload('3', { name: 'Avanzados' })).toEqual({ team_id: 3, name: 'Avanzados' });
    expect(toCreateGroupPayload('3', { name: 'Avanzados', description: 'Ritmo alto' }))
      .toEqual({ team_id: 3, name: 'Avanzados', description: 'Ritmo alto' });
  });

  test('omits description when blank', () => {
    expect(toCreateGroupPayload('3', { name: 'Avanzados', description: '  ' })).toEqual({ team_id: 3, name: 'Avanzados' });
  });
});

describe('toUpdateGroupPayload', () => {
  test('includes only provided fields', () => {
    expect(toUpdateGroupPayload({ name: 'Nuevo nombre' })).toEqual({ name: 'Nuevo nombre' });
    expect(toUpdateGroupPayload({ name: 'Nuevo nombre', description: 'Nueva desc' }))
      .toEqual({ name: 'Nuevo nombre', description: 'Nueva desc' });
  });

  test('allows clearing description to null', () => {
    expect(toUpdateGroupPayload({ name: 'X', description: null })).toEqual({ name: 'X', description: null });
  });

  test('omits name when blank', () => {
    expect(toUpdateGroupPayload({ name: '  ', description: 'Y' })).toEqual({ description: 'Y' });
  });
});

describe('toInvitationModel', () => {
  test('maps snake_case fields to camelCase and coerces ids to string', () => {
    const dto = {
      id: 10, team_id: 1, invitee_email: 'a@b.com', invitee_id: 5, invitee_name: 'Pepe Lota',
      group_id: 3, team_name: 'Corredores del Sur', inviter_id: 7, inviter_name: 'Ana Trainer',
      status: 'pending', expires_at: '2026-08-01T00:00:00.000Z', created_at: '2026-07-31T00:00:00.000Z',
    };
    expect(toInvitationModel(dto)).toEqual({
      id: '10', teamId: '1', email: 'a@b.com', inviteeId: 5, inviteeName: 'Pepe Lota',
      groupId: '3', teamName: 'Corredores del Sur', inviterName: 'Ana Trainer',
      status: 'pending', expiresAt: '2026-08-01T00:00:00.000Z', createdAt: '2026-07-31T00:00:00.000Z',
    });
  });

  test('defaults groupId/teamName to null when the backend omits them', () => {
    const dto = { id: 10, team_id: 1, invitee_email: 'a@b.com', status: 'pending' };
    const model = toInvitationModel(dto);
    expect(model.groupId).toBeNull();
    expect(model.teamName).toBeNull();
    expect(model.inviterName).toBeNull();
  });

  test('returns null for falsy dto', () => {
    expect(toInvitationModel(null)).toBeNull();
    expect(toInvitationModel(undefined)).toBeNull();
  });
});

describe('toInvitePayload', () => {
  test('includes group_id when groupId is provided', () => {
    expect(toInvitePayload('a@b.com', '3')).toEqual({ email: 'a@b.com', group_id: 3 });
  });

  test('omits group_id when groupId is falsy', () => {
    expect(toInvitePayload('a@b.com', '')).toEqual({ email: 'a@b.com' });
    expect(toInvitePayload('a@b.com', null)).toEqual({ email: 'a@b.com' });
    expect(toInvitePayload('a@b.com', undefined)).toEqual({ email: 'a@b.com' });
  });
});

describe('toTierModel', () => {
  test('maps snake_case fields to camelCase', () => {
    const dto = {
      id: 2, name: 'premium', description: 'Beneficios premium', payment_required: true,
      role_id: 1, role_name: 'corredor', tier_amount: 4999,
    };
    expect(toTierModel(dto)).toEqual({
      id: '2', name: 'premium', description: 'Beneficios premium', paymentRequired: true,
      roleId: 1, roleName: 'corredor', tierAmount: 4999,
    });
  });

  test('defaults tierAmount to 0 and description to null when absent', () => {
    const dto = { id: 1, name: 'base', payment_required: false, role_id: 1, role_name: 'corredor' };
    const model = toTierModel(dto);
    expect(model.tierAmount).toBe(0);
    expect(model.description).toBeNull();
  });

  test('returns null for falsy dto', () => {
    expect(toTierModel(null)).toBeNull();
    expect(toTierModel(undefined)).toBeNull();
  });
});

describe('toCreatePreferencePayload', () => {
  test('mapea items a snake_case, omite description si no viene', () => {
    const form = { concept: 'order', items: [{ title: 'Item', quantity: 2, unitPrice: 500 }] };
    expect(toCreatePreferencePayload(form)).toEqual({
      concept: 'order',
      items: [{ title: 'Item', quantity: 2, unit_price: 500 }],
    });
  });

  test('incluye description cuando viene', () => {
    const form = { concept: 'order', description: 'Compra de prueba', items: [{ title: 'Item', quantity: 1, unitPrice: 100 }] };
    expect(toCreatePreferencePayload(form).description).toBe('Compra de prueba');
  });

  test('incluye installment_id cuando viene', () => {
    const form = { concept: 'subscription', items: [{ title: 'Cuota', quantity: 1, unitPrice: 1500 }], installmentId: 501 };
    expect(toCreatePreferencePayload(form).installment_id).toBe(501);
  });

  test('omite installment_id si no viene', () => {
    const form = { concept: 'order', items: [{ title: 'Item', quantity: 1, unitPrice: 100 }] };
    expect(toCreatePreferencePayload(form).installment_id).toBeUndefined();
  });
});

describe('toPreferenceResponseModel', () => {
  test('mapea preference_id/public_key a camelCase', () => {
    expect(toPreferenceResponseModel({ preference_id: 'pref-1', public_key: 'PUB-KEY' })).toEqual({
      preferenceId: 'pref-1', publicKey: 'PUB-KEY',
    });
  });

  test('returns null for falsy dto', () => {
    expect(toPreferenceResponseModel(null)).toBeNull();
  });
});

describe('toProcessPaymentPayload', () => {
  test('mapea a snake_case, incluye preference_id cuando viene', () => {
    const form = {
      token: 'tok', transactionAmount: 1000, paymentMethodId: 'visa', installments: 1, payerEmail: 'a@b.com', preferenceId: 'pref-1',
    };
    expect(toProcessPaymentPayload(form)).toEqual({
      token: 'tok', transaction_amount: 1000, payment_method_id: 'visa', installments: 1, payer_email: 'a@b.com', preference_id: 'pref-1',
    });
  });

  test('omite preference_id si no viene', () => {
    const form = { token: 'tok', transactionAmount: 1000, paymentMethodId: 'visa', installments: 1, payerEmail: 'a@b.com' };
    expect(toProcessPaymentPayload(form).preference_id).toBeUndefined();
  });

  test('incluye installment_id cuando viene', () => {
    const form = { token: 'tok', transactionAmount: 1500, paymentMethodId: 'master', installments: 1, payerEmail: 'a@b.com', installmentId: 501 };
    expect(toProcessPaymentPayload(form).installment_id).toBe(501);
  });

  test('omite installment_id si no viene', () => {
    const form = { token: 'tok', transactionAmount: 1000, paymentMethodId: 'visa', installments: 1, payerEmail: 'a@b.com' };
    expect(toProcessPaymentPayload(form).installment_id).toBeUndefined();
  });

  // Sin `concept`, el backend cobra la cuota de equipo con el access token de
  // Paceron en vez del del entrenador y la plata NO le llega — el pago se
  // aprueba igual, así que no hay ningún síntoma visible. Este test es el que
  // protege esa regresión.
  test('incluye concept cuando viene (team_subscription: dispara el split)', () => {
    const form = {
      token: 'tok', transactionAmount: 25000, paymentMethodId: 'master', installments: 1,
      payerEmail: 'a@b.com', installmentId: 901, concept: 'team_subscription',
    };
    expect(toProcessPaymentPayload(form).concept).toBe('team_subscription');
  });

  test('omite concept si no viene (callers de tier/testbed, sin split)', () => {
    const form = { token: 'tok', transactionAmount: 1000, paymentMethodId: 'visa', installments: 1, payerEmail: 'a@b.com' };
    expect(toProcessPaymentPayload(form).concept).toBeUndefined();
  });
});

describe('toTeamSubscriptionModel', () => {
  const dto = {
    team: { id: 7, name: 'Team Demo', membership_fee: 25000 },
    membership: {
      subscription_status: 'first_payment_pending', init_amount: 25000,
      paid_installments: 0, start_date: '2026-09-01T00:00:00Z',
    },
    next_installment: {
      installment_id: 901, installment_number: 1, installment_amount: 25000,
      next_due_date: null, blocked_date: null,
    },
    has_debt: false,
    mercadopago: { public_key: 'APP_USR-x', concept: 'team_subscription', marketplace: true },
  };

  test('mapea los 5 bloques a camelCase y coacciona el id del equipo a string', () => {
    expect(toTeamSubscriptionModel(dto)).toEqual({
      team: { id: '7', name: 'Team Demo', membershipFee: 25000 },
      membership: {
        subscriptionStatus: 'first_payment_pending', initAmount: 25000,
        paidInstallments: 0, startDate: '2026-09-01T00:00:00Z',
      },
      nextInstallment: {
        installmentId: 901, installmentNumber: 1, installmentAmount: 25000,
        nextDueDate: null, blockedDate: null,
      },
      hasDebt: false,
      mercadopago: { publicKey: 'APP_USR-x', concept: 'team_subscription', marketplace: true },
    });
  });

  // Equipo gratis: el backend corta antes y no manda next_installment ni
  // mercadopago. La UI usa `nextInstallment` para decidir si hay algo que
  // pagar, así que tiene que quedar null, no un objeto a medias.
  test('nextInstallment y mercadopago quedan null cuando el backend los omite', () => {
    const free = {
      team: { id: 1, name: 'Gratis', membership_fee: 0 },
      membership: { subscription_status: 'active', init_amount: 0, paid_installments: 0, start_date: null },
      has_debt: false,
    };
    const model = toTeamSubscriptionModel(free);
    expect(model.nextInstallment).toBeNull();
    expect(model.mercadopago).toBeNull();
    expect(model.membership.subscriptionStatus).toBe('active');
  });

  test('has_debt se normaliza a boolean', () => {
    expect(toTeamSubscriptionModel({ ...dto, has_debt: undefined }).hasDebt).toBe(false);
    expect(toTeamSubscriptionModel({ ...dto, has_debt: true }).hasDebt).toBe(true);
  });

  test('devuelve null para dto falsy', () => {
    expect(toTeamSubscriptionModel(null)).toBeNull();
  });
});

describe('toTeamSubscriptionsListModel', () => {
  test('mapea team_id/membership_fee y cada miembro a camelCase, userId como string', () => {
    const dto = {
      team_id: 3,
      membership_fee: 1500,
      members: [
        { user_id: 12, status: 'active', subscription_status: 'active', has_debt: false, init_amount: 1500, paid_installments: 2 },
        { user_id: 15, status: 'overdue', subscription_status: 'active', has_debt: true, init_amount: 1500, paid_installments: 1 },
      ],
    };
    expect(toTeamSubscriptionsListModel(dto)).toEqual({
      teamId: '3',
      membershipFee: 1500,
      members: [
        { userId: '12', status: 'active', subscriptionStatus: 'active', hasDebt: false, initAmount: 1500, paidInstallments: 2 },
        { userId: '15', status: 'overdue', subscriptionStatus: 'active', hasDebt: true, initAmount: 1500, paidInstallments: 1 },
      ],
    });
  });

  test('members vacío o ausente no rompe', () => {
    expect(toTeamSubscriptionsListModel({ team_id: 3, membership_fee: 0, members: [] }).members).toEqual([]);
    expect(toTeamSubscriptionsListModel({ team_id: 3, membership_fee: 0 }).members).toEqual([]);
  });

  test('dto falsy devuelve forma vacía, no null', () => {
    expect(toTeamSubscriptionsListModel(null)).toEqual({ teamId: null, membershipFee: 0, members: [] });
  });
});

describe('toTeamConfigurationModel', () => {
  test('mapea max_members y minimum_fee', () => {
    expect(toTeamConfigurationModel({ max_members: 25, minimum_fee: 20000 })).toEqual({ maxMembers: 25, minimumFee: 20000 });
  });

  test('devuelve null para dto falsy', () => {
    expect(toTeamConfigurationModel(null)).toBeNull();
  });
});

describe('toPaymentModel', () => {
  test('maps snake_case fields to camelCase', () => {
    const dto = {
      id: 1, amount: 1000, concept: 'order', created_at: '2026-09-02T00:00:00.000Z', currency_id: 'ARS',
      description: 'desc', external_reference: 'ext-1', installments: 1, payer_email: 'a@b.com',
      payment_id: 'mp-1', payment_method_id: 'visa', preference_id: 'pref-1', status: 'approved', status_detail: 'accredited',
    };
    expect(toPaymentModel(dto)).toEqual({
      id: '1', amount: 1000, concept: 'order', createdAt: '2026-09-02T00:00:00.000Z', currencyId: 'ARS',
      description: 'desc', externalReference: 'ext-1', installments: 1, payerEmail: 'a@b.com',
      paymentId: 'mp-1', paymentMethodId: 'visa', preferenceId: 'pref-1', status: 'approved', statusDetail: 'accredited',
    });
  });

  test('returns null for falsy dto', () => {
    expect(toPaymentModel(null)).toBeNull();
  });
});

describe('toSubscriptionModel', () => {
  test('maps a first_payment_pending subscription to camelCase', () => {
    const dto = {
      subscription_id: 77, subscription_status: 'first_payment_pending',
      installment_id: 501, installment_number: 1, installment_amount: 1500,
      next_due_date: null, blocked_date: null, paid_installments: 0,
      tier: { id: 11, name: 'premium', hierarchy: 2, payment_required: true },
      role: { id: 3, name: 'corredor' },
      mercadopago: { public_key: 'APP_USR-test' },
    };
    expect(toSubscriptionModel(dto)).toEqual({
      subscriptionId: 77, subscriptionStatus: 'first_payment_pending',
      installmentId: 501, installmentNumber: 1, installmentAmount: 1500,
      nextDueDate: null, blockedDate: null, paidInstallments: 0,
      tier: { id: 11, name: 'premium', hierarchy: 2, paymentRequired: true },
      role: { id: 3, name: 'corredor' },
      mercadopago: { publicKey: 'APP_USR-test' },
    });
  });

  test('maps a free-tier subscription (no installment fields) — tier/role only', () => {
    const dto = { tier: { id: 10, name: 'base', hierarchy: 1, payment_required: false }, role: { id: 3, name: 'corredor' } };
    const model = toSubscriptionModel(dto);
    expect(model.subscriptionId).toBeNull();
    expect(model.subscriptionStatus).toBeNull();
    expect(model.installmentId).toBeNull();
    expect(model.paidInstallments).toBe(0);
    expect(model.tier).toEqual({ id: 10, name: 'base', hierarchy: 1, paymentRequired: false });
  });

  test('tier and role default to null when absent', () => {
    const model = toSubscriptionModel({});
    expect(model.tier).toBeNull();
    expect(model.role).toBeNull();
    expect(model.mercadopago).toBeNull();
  });

  test('returns null for falsy dto', () => {
    expect(toSubscriptionModel(null)).toBeNull();
    expect(toSubscriptionModel(undefined)).toBeNull();
  });
});

describe('mergeSessionExercises', () => {
  const session = {
    exercises: [
      { exerciseId: '1', role: 'warmup', repeatCount: 1, restMinutes: 0 },
      { exerciseId: '2', role: 'main', repeatCount: 3, restMinutes: 2 },
    ],
  };

  test('agrega los ids nuevos al final, con rol "main" y defaults', () => {
    const result = mergeSessionExercises(session, ['5', '6']);
    expect(result).toEqual([
      { exerciseId: '1', role: 'warmup', repeatCount: 1, restMinutes: 0 },
      { exerciseId: '2', role: 'main', repeatCount: 3, restMinutes: 2 },
      { exerciseId: '5', role: 'main', repeatCount: 1, restMinutes: 0 },
      { exerciseId: '6', role: 'main', repeatCount: 1, restMinutes: 0 },
    ]);
  });

  test('no muta el array de ejercicios original de la sesión', () => {
    const before = JSON.stringify(session.exercises);
    mergeSessionExercises(session, ['9']);
    expect(JSON.stringify(session.exercises)).toBe(before);
  });

  test('con lista vacía de ids nuevos, devuelve los existentes sin cambios', () => {
    expect(mergeSessionExercises(session, [])).toEqual(session.exercises);
  });
});

describe('toGroupAssignmentModel', () => {
  test('mapea una asignación sin horario (asíncrona sin ventana)', () => {
    const dto = { id: 1, group_id: 5, date: '2026-10-05', kind: 'other', other_name: 'Elongación', is_presencial: false, position: 1 };
    expect(toGroupAssignmentModel(dto)).toEqual({
      id: '1', groupId: '5', date: '2026-10-05', kind: 'other',
      otherName: 'Elongación', sessionInstance: null, cancelledReason: null,
      isPresencial: false, timeFrom: null, timeTo: null,
      location: null, position: 1, sourcePlanId: null,
    });
  });

  test('mapea una asignación presencial con sesión instanciada, horario y ubicación — campos SIN prefijo presencial_', () => {
    const dto = {
      id: 2, group_id: 5, date: '2026-10-06', kind: 'training',
      session_instance: {
        id: 123, name: 'Fartlek 5K', description: null,
        exercises: [{ id: 456, name: 'Trote', role: 'warmup', repeat_count: 1, rest_minutes: 0 }],
      },
      is_presencial: true, time_from: '08:00', time_to: '09:30',
      location: { lat: -34.6, lng: -58.4, label: 'Plaza' }, source_plan_id: 3, position: 1,
    };
    const model = toGroupAssignmentModel(dto);
    expect(model.sessionInstance).toEqual({
      id: '123', name: 'Fartlek 5K', description: null, sourceSessionId: null,
      presencialOpen: null, openedAt: null, closedAt: null,
      exercises: [{ id: '456', name: 'Trote', role: 'warmup', repeatCount: 1, restMinutes: 0, sourceExerciseId: null, kind: null, description: null, intensity: null, minutes: null, distanceM: null, speedKph: null, muscleGroup: null, videoUrl: null }],
    });
    expect(model.timeFrom).toBe('08:00');
    expect(model.timeTo).toBe('09:30');
    expect(model.location).toEqual({ lat: -34.6, lng: -58.4, label: 'Plaza' });
    expect(model.sourcePlanId).toBe('3');
  });

  test('deja timeFrom/timeTo en null cuando el DTO no los trae', () => {
    const dto = { id: 2, group_id: 5, date: '2026-10-06', kind: 'training', is_presencial: false, position: 1 };
    const model = toGroupAssignmentModel(dto);
    expect(model.timeFrom).toBeNull();
    expect(model.timeTo).toBeNull();
    expect(model.location).toBeNull();
  });

  test('mapea session_id/exercise_id de origen cuando el backend los trae (Gap 7)', () => {
    const dto = {
      id: 2, group_id: 5, date: '2026-10-06', kind: 'training',
      session_instance: {
        id: 123, name: 'Fartlek 5K', description: null, session_id: 9,
        exercises: [{ id: 456, name: 'Trote', role: 'warmup', repeat_count: 1, rest_minutes: 0, exercise_id: 4 }],
      },
      is_presencial: false, position: 1,
    };
    const model = toGroupAssignmentModel(dto);
    expect(model.sessionInstance.sourceSessionId).toBe('9');
    expect(model.sessionInstance.exercises[0].sourceExerciseId).toBe('4');
  });

  test('session_instance null (asignación sin sesión, ej. other/cancelled)', () => {
    const dto = { id: 3, group_id: 5, date: '2026-10-07', kind: 'other', other_name: 'Elongación', session_instance: null, is_presencial: false, position: 1 };
    expect(toGroupAssignmentModel(dto).sessionInstance).toBeNull();
  });

  test('returns null for falsy dto', () => {
    expect(toGroupAssignmentModel(null)).toBeNull();
  });
});

describe('toSessionInstanceModel -- presencialOpen/openedAt/closedAt (Gap 26)', () => {
  test('instancia standalone con sesión ya abierta', () => {
    const dto = {
      id: 10, name: 'Fondo', description: null, exercises: [],
      presencial_open: true, opened_at: '2026-10-04T10:00:00Z', closed_at: null,
    };
    const model = toSessionInstanceModel(dto);
    expect(model.presencialOpen).toBe(true);
    expect(model.openedAt).toBe('2026-10-04T10:00:00Z');
    expect(model.closedAt).toBeNull();
  });

  test('instancia standalone ya cerrada', () => {
    const dto = {
      id: 10, name: 'Fondo', description: null, exercises: [],
      presencial_open: false, opened_at: '2026-10-04T10:00:00Z', closed_at: '2026-10-04T11:00:00Z',
    };
    const model = toSessionInstanceModel(dto);
    expect(model.presencialOpen).toBe(false);
    expect(model.closedAt).toBe('2026-10-04T11:00:00Z');
  });

  test('día no presencial o copia embebida del calendario -- los 3 campos quedan null, no undefined', () => {
    const model = toSessionInstanceModel({ id: 10, name: 'Fondo', description: null, exercises: [] });
    expect(model.presencialOpen).toBeNull();
    expect(model.openedAt).toBeNull();
    expect(model.closedAt).toBeNull();
  });
});

describe('toAggregatedAssignmentModel', () => {
  test('suma group_name/team_id/team_name y mapea presencial_collision', () => {
    const dto = {
      id: 5, group_id: 7, date: '2026-10-05', kind: 'training', other_name: null,
      session_instance: null, cancelled_reason: null, is_presencial: true,
      time_from: '08:00', time_to: '09:30',
      location: { lat: -34.6, lng: -58.4, label: 'Plaza' },
      source_plan_id: null, position: 1,
      group_name: 'Elite AM', team_id: 3, team_name: 'Runners Norte',
      presencial_collision: {
        type: 'same_team',
        conflicts: [{ group_id: 9, group_name: 'Elite PM', team_id: 3, team_name: 'Runners Norte', date: '2026-10-05', time_from: '08:30', time_to: '10:00' }],
      },
    };
    const model = toAggregatedAssignmentModel(dto);
    expect(model.groupId).toBe('7');
    expect(model.groupName).toBe('Elite AM');
    expect(model.teamId).toBe('3');
    expect(model.teamName).toBe('Runners Norte');
    expect(model.timeFrom).toBe('08:00');
    expect(model.timeTo).toBe('09:30');
    expect(model.presencialCollision).toEqual({
      type: 'same_team',
      conflicts: [{ group_id: 9, group_name: 'Elite PM', team_id: 3, team_name: 'Runners Norte', date: '2026-10-05', time_from: '08:30', time_to: '10:00' }],
    });
  });

  test('presencialCollision es null si la asignación no colisiona', () => {
    const dto = {
      id: 5, group_id: 7, date: '2026-10-05', kind: 'other', other_name: 'Charla', position: 1,
      session_instance: null, cancelled_reason: null, is_presencial: false,
      time_from: null, time_to: null, location: null,
      source_plan_id: null, group_name: 'Elite AM', team_id: 3, team_name: 'Runners Norte',
    };
    const model = toAggregatedAssignmentModel(dto);
    expect(model.presencialCollision).toBeNull();
  });
});

describe('toAssignmentPayload', () => {
  test('entrenamiento no presencial manda session_id e is_presencial false, sin horarios/ubicación', () => {
    const payload = toAssignmentPayload({ kind: 'training', sessionId: '9', isPresencial: false });
    expect(payload).toEqual({ kind: 'training', session_id: 9, is_presencial: false });
  });

  test('entrenamiento presencial manda horarios y ubicación, sin prefijo presencial_', () => {
    const payload = toAssignmentPayload({
      kind: 'training', sessionId: '9', isPresencial: true,
      timeFrom: '08:00', timeTo: '09:30',
      location: { lat: -34.6, lng: -58.4, label: 'Plaza' },
    });
    expect(payload).toEqual({
      kind: 'training', session_id: 9, is_presencial: true,
      time_from: '08:00', time_to: '09:30',
      location: { lat: -34.6, lng: -58.4, label: 'Plaza' },
    });
  });

  test('entrenamiento con KEEP_CURRENT_SESSION no manda session_id (Gap 7 — conserva la instancia actual)', () => {
    const payload = toAssignmentPayload({ kind: 'training', sessionId: KEEP_CURRENT_SESSION, isPresencial: false });
    expect(payload).toEqual({ kind: 'training', is_presencial: false });
    expect(payload).not.toHaveProperty('session_id');
  });

  test('cancelado manda solo cancelled_reason, sin session_id (el backend lo preserva)', () => {
    expect(toAssignmentPayload({ kind: 'cancelled', cancelledReason: 'Lluvia' })).toEqual({
      kind: 'cancelled', cancelled_reason: 'Lluvia',
    });
  });

  test('incluye date solo cuando el assignment lo trae (§8.2 — el PUT lo ignora, el POST lo requiere)', () => {
    const withDate = toAssignmentPayload({ kind: 'cancelled', cancelledReason: 'Lluvia', date: '2026-03-24' });
    expect(withDate).toHaveProperty('date', '2026-03-24');

    const withoutDate = toAssignmentPayload({ kind: 'cancelled', cancelledReason: 'Lluvia' });
    expect(withoutDate).not.toHaveProperty('date');
  });

  test('other con horario e is_presencial false manda time_from/time_to igual (§7.2 — horario desacoplado de presencialidad)', () => {
    const payload = toAssignmentPayload({
      kind: 'other', otherName: 'Charla de nutrición', isPresencial: false,
      timeFrom: '19:00', timeTo: '20:00',
    });
    expect(payload).toEqual({
      kind: 'other', other_name: 'Charla de nutrición', is_presencial: false,
      time_from: '19:00', time_to: '20:00',
    });
  });
});

describe('toTrainingPlanModel — days anidado con activities', () => {
  test('mapea day_count y cada activity (default_presencial/default_time_from/default_time_to/default_location a isPresencial/presencialTimeFrom/presencialTimeTo/presencialLocation)', () => {
    const dto = {
      id: 1, owner_id: 7, name: 'Plan', description: '', created_at: 'x', updated_at: 'x',
      day_count: 3,
      days: [
        { sequence_no: 1, activities: [
          { position: 1, kind: 'training', other_name: null, session_id: 9, default_presencial: true, default_time_from: '08:00', default_time_to: '09:30', default_location: { lat: -34.6, lng: -58.4, label: 'Plaza' } },
          { position: 2, kind: 'other', other_name: 'Natación', session_id: null, default_presencial: false, default_time_from: null, default_time_to: null, default_location: null },
        ] },
        { sequence_no: 3, activities: [] },
      ],
    };
    const model = toTrainingPlanModel(dto);
    expect(model.dayCount).toBe(3);
    expect(model.days).toHaveLength(2); // el shape del modelo preserva lo que vino, denso lo hace el form
    expect(model.days[0].activities[0]).toMatchObject({ position: 1, isPresencial: true, presencialTimeFrom: '08:00', presencialTimeTo: '09:30', presencialLocation: { lat: -34.6, lng: -58.4, label: 'Plaza' } });
    expect(model.days[0].activities[1]).toMatchObject({ position: 2, kind: 'other', otherName: 'Natación', isPresencial: false, presencialTimeFrom: null, presencialTimeTo: null, presencialLocation: null });
    expect(model.days[1]).toMatchObject({ sequenceNo: 3, activities: [] });
  });

  test('una activity sin default_presencial (planes viejos, campo nunca seteado) mapea isPresencial false', () => {
    const dto = {
      id: 1, owner_id: 7, name: 'Plan', description: '', created_at: 'x', updated_at: 'x', day_count: 1,
      days: [{ sequence_no: 1, activities: [{ position: 1, kind: 'other', other_name: 'Elongación', session_id: null }] }],
    };
    expect(toTrainingPlanModel(dto).days[0].activities[0]).toMatchObject({ isPresencial: false, presencialTimeFrom: null, presencialTimeTo: null, presencialLocation: null });
  });
});

describe('toCreateTrainingPlanPayload — days anidado con activities', () => {
  test('manda day_count y cada activity con su position; una presencial manda default_presencial true + horarios + ubicación', () => {
    const form = {
      ownerId: 7, name: 'Plan', description: '', dayCount: 3,
      days: [
        { sequenceNo: 1, activities: [{ position: 1, kind: 'training', otherName: null, sessionId: '9', isPresencial: true, presencialTimeFrom: '08:00', presencialTimeTo: '09:30', presencialLocation: { lat: -34.6, lng: -58.4, label: 'Plaza' } }] },
        { sequenceNo: 3, activities: [] },
      ],
    };
    const payload = toCreateTrainingPlanPayload(form);
    expect(payload.day_count).toBe(3);
    expect(payload.days[0]).toMatchObject({ sequence_no: 1 });
    expect(payload.days[0].activities[0]).toMatchObject({
      position: 1, default_presencial: true, default_time_from: '08:00', default_time_to: '09:30',
      default_location: { lat: -34.6, lng: -58.4, label: 'Plaza' },
    });
    expect(payload.days[1]).toMatchObject({ sequence_no: 3, activities: [] });
  });

  test('una activity no presencial manda default_presencial false, horarios y ubicación null', () => {
    const form = {
      ownerId: 7, name: 'Plan', description: '', dayCount: 1,
      days: [{ sequenceNo: 1, activities: [{ position: 1, kind: 'other', otherName: 'Elongación', sessionId: null, isPresencial: false, presencialTimeFrom: '', presencialTimeTo: '', presencialLocation: null }] }],
    };
    expect(toCreateTrainingPlanPayload(form).days[0].activities[0]).toMatchObject({
      default_presencial: false, default_time_from: null, default_time_to: null, default_location: null,
    });
  });
});

describe('toStampPayload', () => {
  test('arma el body de POST stamp', () => {
    expect(toStampPayload({ planId: '5', startDate: '2026-03-10', force: false })).toEqual({
      plan_id: 5, start_date: '2026-03-10', force: false, exclude_dates: [],
    });
  });

  test('force default a false si no se pasa', () => {
    expect(toStampPayload({ planId: '5', startDate: '2026-03-10' })).toEqual({
      plan_id: 5, start_date: '2026-03-10', force: false, exclude_dates: [],
    });
  });

  test('incluye exclude_dates cuando se pasa (Gap 8)', () => {
    expect(toStampPayload({ planId: '5', startDate: '2026-03-10', force: true, excludeDates: ['2026-03-12'] })).toEqual({
      plan_id: 5, start_date: '2026-03-10', force: true, exclude_dates: ['2026-03-12'],
    });
  });
});

describe('toBulkAssignPayload', () => {
  test('arma el body de bulk-assign: dates + el mismo shape que toAssignmentPayload', () => {
    const payload = toBulkAssignPayload({
      dates: ['2026-10-05', '2026-10-06'],
      day: { kind: 'other', otherName: 'Elongación', isPresencial: false },
    });
    expect(payload).toEqual({ dates: ['2026-10-05', '2026-10-06'], kind: 'other', other_name: 'Elongación', is_presencial: false });
  });

  test('con una asignación de entrenamiento presencial, incluye horario y ubicación sin prefijo presencial_', () => {
    const payload = toBulkAssignPayload({
      dates: ['2026-10-05'],
      day: {
        kind: 'training', sessionId: '9', isPresencial: true,
        timeFrom: '08:00', timeTo: '09:30',
        location: { lat: -34.6, lng: -58.4, label: 'Plaza' },
      },
    });
    expect(payload).toEqual({
      dates: ['2026-10-05'], kind: 'training', session_id: 9, is_presencial: true,
      time_from: '08:00', time_to: '09:30',
      location: { lat: -34.6, lng: -58.4, label: 'Plaza' },
    });
  });
});

describe('toRunnerSessionModel', () => {
  test('mapea snake_case a camelCase', () => {
    const dto = {
      id: 8, session_instance_id: 101, athlete_user_id: 3, status: 'wip',
      start_date: '2026-09-24T10:00:00Z', end_date: null,
    };
    expect(toRunnerSessionModel(dto)).toEqual({
      id: '8', sessionInstanceId: '101', athleteUserId: '3', status: 'wip',
      startDate: '2026-09-24T10:00:00Z', endDate: null,
    });
  });

  test('null para dto ausente', () => {
    expect(toRunnerSessionModel(null)).toBeNull();
    expect(toRunnerSessionModel(undefined)).toBeNull();
  });
});

describe('toSessionFeedbackModel', () => {
  test('mapea los campos del workout_feedback', () => {
    const dto = {
      id: 12, assigned_session_id: 101, assigned_exercise_id: 501, athlete_user_id: 3,
      team_id: null, exercise_name: 'Sentadilla', set_number: 2, completion_status: 'completed',
      started_at: 'a', ended_at: 'b', duration_ms: 210000, active_duration_ms: 200000,
      distance_meters: 1200.5, report_source: 'gps', points_count: 4,
    };
    expect(toSessionFeedbackModel(dto)).toMatchObject({
      id: '12', assignedSessionId: '101', assignedExerciseId: '501', athleteUserId: '3',
      teamId: null, exerciseName: 'Sentadilla', setNumber: 2, completionStatus: 'completed',
      durationMs: 210000, activeDurationMs: 200000, distanceMeters: 1200.5,
      reportSource: 'gps', pointsCount: 4,
    });
  });

  test('null para dto ausente', () => {
    expect(toSessionFeedbackModel(null)).toBeNull();
  });
});

describe('toSessionFeedbackListModel', () => {
  test('agrupa por ejercicio y ordena por set', () => {
    const dtos = [
      { id: 1, assigned_session_id: 101, assigned_exercise_id: 501, set_number: 2, completion_status: 'completed' },
      { id: 2, assigned_session_id: 101, assigned_exercise_id: 500, set_number: 1, completion_status: 'skipped' },
      { id: 3, assigned_session_id: 101, assigned_exercise_id: 501, set_number: 1, completion_status: 'completed' },
    ];
    const groups = toSessionFeedbackListModel(dtos);
    expect(groups).toHaveLength(2);
    const ej500 = groups.find((g) => g.exerciseId === '500');
    const ej501 = groups.find((g) => g.exerciseId === '501');
    expect(ej500.sets.map((s) => s.setNumber)).toEqual([1]);
    expect(ej501.sets.map((s) => s.setNumber)).toEqual([1, 2]);
  });

  test('ignora dtos nulos', () => {
    expect(toSessionFeedbackListModel([{ assigned_session_id: 101, assigned_exercise_id: 1, set_number: 1 }, null])).toHaveLength(1);
  });

  test('vacío → []', () => {
    expect(toSessionFeedbackListModel()).toEqual([]);
  });
});

describe('buildSessionReviewModel', () => {
  const sessionInstance = {
    id: 101,
    exercises: [
      { id: 501, name: 'Sentadilla', repeatCount: 2, restMinutes: 2 },
      { id: 502, name: 'Trotar', repeatCount: 1, restMinutes: 1 },
    ],
  };

  test('serie sin feedback → unregistered', () => {
    const model = buildSessionReviewModel(sessionInstance, []);
    expect(model[0].rows).toEqual([
      { setNumber: 1, status: 'unregistered', feedback: null },
      { setNumber: 2, status: 'unregistered', feedback: null },
    ]);
  });

  test('mergea el feedback agrupado: completed/skipped según completion_status', () => {
    const groups = [
      {
        exerciseId: '501',
        sets: [
          { setNumber: 1, completionStatus: 'completed', id: '10' },
          { setNumber: 2, completionStatus: 'skipped', id: '11' },
        ],
      },
    ];
    const model = buildSessionReviewModel(sessionInstance, groups);
    expect(model[0].rows[0]).toMatchObject({ setNumber: 1, status: 'completed', feedback: { id: '10' } });
    expect(model[0].rows[1]).toMatchObject({ setNumber: 2, status: 'skipped', feedback: { id: '11' } });
    expect(model[1].rows[0].status).toBe('unregistered'); // ejercicio sin feedback
  });

  test('mergea feedback legacy con set_number base 0 en la serie 1', () => {
    const groups = [
      {
        exerciseId: '501',
        sets: [
          { setNumber: 0, completionStatus: 'completed', id: 'legacy-10' },
        ],
      },
    ];
    const model = buildSessionReviewModel(sessionInstance, groups);
    expect(model[0].rows[0]).toMatchObject({ setNumber: 1, status: 'completed', feedback: { id: 'legacy-10' } });
    expect(model[0].rows[1].status).toBe('unregistered');
  });

  test('repeatCount ausente → al menos una fila', () => {
    const model = buildSessionReviewModel({ exercises: [{ id: 1, name: 'X' }] }, []);
    expect(model[0].rows).toHaveLength(1);
  });

  test('sin exercises → []', () => {
    expect(buildSessionReviewModel({}, [])).toEqual([]);
  });
});

describe('toRunnerSessionStartPayload', () => {
  test('solo start_date sin atleta (auto)', () => {
    expect(toRunnerSessionStartPayload({ startDate: '2026-09-24T10:00:00.000Z', athleteUserId: null })).toEqual({
      start_date: '2026-09-24T10:00:00.000Z',
    });
  });

  test('con atleta, athlete_user_id a Number', () => {
    expect(toRunnerSessionStartPayload({ startDate: 'd', athleteUserId: '7' })).toEqual({
      start_date: 'd',
      athlete_user_id: 7,
    });
  });

  test('con competitionId, competition_id a Number (Spec 4b)', () => {
    expect(toRunnerSessionStartPayload({ startDate: 'd', athleteUserId: null, competitionId: '12' })).toEqual({
      start_date: 'd',
      competition_id: 12,
    });
  });

  test('sin competitionId no manda el campo', () => {
    expect(toRunnerSessionStartPayload({ startDate: 'd', athleteUserId: null, competitionId: null })).toEqual({
      start_date: 'd',
    });
  });
});

describe('toFeedbackEditPayload', () => {
  test('solo manda los campos editados, omite nulls', () => {
    expect(toFeedbackEditPayload({ durationMs: 210000, activeDurationMs: null, distanceMeters: undefined })).toEqual({
      duration_ms: 210000,
    });
  });

  test('redondea ms y deja la distancia numérica', () => {
    expect(toFeedbackEditPayload({ durationMs: 210.6, distanceMeters: '12.5' })).toEqual({
      duration_ms: 211,
      distance_meters: 12.5,
    });
  });

  test('vacío → {} (PATCH sin cambios)', () => {
    expect(toFeedbackEditPayload({})).toEqual({});
  });

  test('incluye annotations y started/ended cuando se editan', () => {
    expect(toFeedbackEditPayload({
      annotations: 'Muy dura la última',
      startedAt: '2026-09-24T18:00:00.000Z',
      endedAt: '2026-09-24T18:03:30.000Z',
    })).toEqual({
      started_at: '2026-09-24T18:00:00.000Z',
      ended_at: '2026-09-24T18:03:30.000Z',
      annotations: 'Muy dura la última',
    });
  });

  test('annotations vacío (string) se manda para borrar la nota; undefined se omite', () => {
    expect(toFeedbackEditPayload({ annotations: '' })).toEqual({ annotations: '' });
    expect(toFeedbackEditPayload({ annotations: undefined })).toEqual({});
  });
});

describe('toSessionMessageModel', () => {
  test('mapea snake_case a camelCase, ids a string', () => {
    const dto = {
      id: 501,
      session_instance_id: 88,
      sender_user_id: 12,
      sender_role: 'trainer',
      type: 'aviso',
      recipient_mode: 'direct',
      recipient_user_ids: [34],
      body: 'Bajen el ritmo',
      reply_to_message_id: null,
      created_at: '2026-10-09T10:00:00Z',
    };
    expect(toSessionMessageModel(dto)).toEqual({
      id: '501',
      sessionInstanceId: '88',
      senderUserId: '12',
      senderRole: 'trainer',
      type: 'aviso',
      recipientMode: 'direct',
      recipientUserIds: ['34'],
      body: 'Bajen el ritmo',
      replyToMessageId: null,
      createdAt: '2026-10-09T10:00:00Z',
    });
  });

  test('recipient_user_ids vacío cuando recipient_mode es all', () => {
    const dto = {
      id: 502, session_instance_id: 88, sender_user_id: 12, sender_role: 'trainer',
      type: 'info', recipient_mode: 'all', recipient_user_ids: [], body: 'Hola a todos',
      reply_to_message_id: null, created_at: '2026-10-09T10:01:00Z',
    };
    expect(toSessionMessageModel(dto).recipientUserIds).toEqual([]);
  });

  test('null da null', () => {
    expect(toSessionMessageModel(null)).toBeNull();
  });
});

describe('toSessionMessagePayload', () => {
  test('arma el body snake_case, sin reply_to_message_id si no viene', () => {
    expect(toSessionMessagePayload({
      type: 'info', recipientMode: 'all', recipientUserIds: [], body: 'Hola',
    })).toEqual({ type: 'info', recipient_mode: 'all', recipient_user_ids: [], body: 'Hola' });
  });

  test('incluye reply_to_message_id como número cuando viene', () => {
    expect(toSessionMessagePayload({
      type: 'info', recipientMode: 'direct', recipientUserIds: ['12'], body: 'Dale', replyToMessageId: '501',
    })).toEqual({
      type: 'info', recipient_mode: 'direct', recipient_user_ids: [12], body: 'Dale', reply_to_message_id: 501,
    });
  });

  test('recipient_user_ids siempre sale numérico, aunque entre como string', () => {
    expect(toSessionMessagePayload({
      type: 'info', recipientMode: 'multiple', recipientUserIds: ['7', '8'], body: 'Hola',
    }).recipient_user_ids).toEqual([7, 8]);
  });
});

// ─── Ejercicios ───────────────────────────────────────────────────────────
// Estos dos normalizers no tenían cobertura antes de este branch, y el payload
// cambia con el reemplazo del enum de tipos (ver utils/exercise-field-matrix.js).
describe('toExerciseModel', () => {
  const dto = {
    id: 7,
    owner_id: 3,
    name: 'Tempo 12 minutos',
    description: 'Intervalo a tempo fuerte.',
    kind: 'velocidad_tiempo',
    minutes: 12,
    distance_m: null,
    speed_kph: 14,
    muscle_group: null,
    video_url: null,
    created_at: '2026-10-01T00:00:00Z',
    updated_at: '2026-10-02T00:00:00Z',
  };

  test('mapea el DTO a camelCase', () => {
    expect(toExerciseModel(dto)).toMatchObject({
      id: '7',
      ownerId: 3,
      name: 'Tempo 12 minutos',
      description: 'Intervalo a tempo fuerte.',
      kind: 'velocidad_tiempo',
      minutes: 12,
      distanceM: null,
      speedKph: 14,
      muscleGroup: null,
    });
  });

  test('el id se normaliza a string (es lo que compara el resto de la app)', () => {
    expect(toExerciseModel(dto).id).toBe('7');
  });

  test('preserva el kind tal cual — no lo mapea ni lo valida', () => {
    // El normalizer es tonto a propósito: si el backend manda un tipo que el
    // front no conoce, es la matriz (no el normalizer) la que no muestra nada.
    expect(toExerciseModel({ ...dto, kind: 'velocidad_tiempo' }).kind).toBe('velocidad_tiempo');
    expect(toExerciseModel({ ...dto, kind: 'algo_nuevo' }).kind).toBe('algo_nuevo');
  });

  test('los ausentes pasan por ?? null (no undefined)', () => {
    const model = toExerciseModel({ id: 1, name: 'X' });
    expect(model.description).toBeNull();
    expect(model.minutes).toBeNull();
    expect(model.distanceM).toBeNull();
    expect(model.speedKph).toBeNull();
    expect(model.muscleGroup).toBeNull();
  });

  test('conserva description vacío como cadena, no null (distingue "" de ausente)', () => {
    expect(toExerciseModel({ ...dto, description: '' }).description).toBe('');
  });

  test('no expone intensity (columna eliminada del dominio)', () => {
    const model = toExerciseModel({ ...dto, intensity: 'light' });
    expect(model.intensity).toBeUndefined();
    expect(model).not.toHaveProperty('intensity');
  });

  test('devuelve null si no hay dto', () => {
    expect(toExerciseModel(null)).toBeNull();
    expect(toExerciseModel(undefined)).toBeNull();
  });
});

describe('toCreateExercisePayload', () => {
  // El form YA coerciona a Number|null antes de llamar (los inputs son strings):
  // `minutes ? Number(minutes) : null`. Acá se respeta esa forma, que es la real.
  const form = {
    ownerId: 3,
    name: 'Tempo 12 minutos',
    description: 'Intervalo a tempo fuerte.',
    kind: 'velocidad_tiempo',
    minutes: 12,
    distanceM: null,
    speedKph: 14,
    muscleGroup: null,
  };

  test('mapea a snake_case', () => {
    expect(toCreateExercisePayload(form)).toEqual({
      owner_id: 3,
      name: 'Tempo 12 minutos',
      description: 'Intervalo a tempo fuerte.',
      kind: 'velocidad_tiempo',
      minutes: 12,
      speed_kph: 14,
    });
  });

  test('omite las claves cuyo valor es null (no manda basura)', () => {
    const payload = toCreateExercisePayload(form);
    expect(payload).not.toHaveProperty('distance_m');
    expect(payload).not.toHaveProperty('muscle_group');
  });

  test('description vacío se manda como null (columna nullable)', () => {
    expect(toCreateExercisePayload({ ...form, description: '' }).description).toBeNull();
  });

  test('description ausente se manda como null', () => {
    expect(toCreateExercisePayload({ ...form, description: undefined }).description).toBeNull();
  });

  test('0 es un valor válido y se manda — no se confunde con "vacío"', () => {
    const payload = toCreateExercisePayload({ ...form, distanceM: 0, minutes: 0 });
    expect(payload.distance_m).toBe(0);
    expect(payload.minutes).toBe(0);
  });

  test('omite el string vacío si el caller lo pasa sin coercionar', () => {
    // El form nunca lo hace, pero mandarle '' a una columna int de Postgres es
    // un 400. El borde con la API no debería depender de la memoria del caller.
    const payload = toCreateExercisePayload({ ...form, distanceM: '', minutes: '' });
    expect(payload).not.toHaveProperty('distance_m');
    expect(payload).not.toHaveProperty('minutes');
  });

  test('no manda intensity aunque el form lo traiga (columna eliminada)', () => {
    const payload = toCreateExercisePayload({ ...form, intensity: 'vigorous' });
    expect(payload).not.toHaveProperty('intensity');
  });

  test('el kind viaja siempre, incluso siendo desconocido', () => {
    expect(toCreateExercisePayload({ ...form, kind: 'algo_nuevo' }).kind).toBe('algo_nuevo');
  });

  test('el mismo normalizer sirve para create y update (PUT reemplaza completo)', () => {
    // Documenta una arista conocida del dominio: PUT /exercises/{id} es
    // reemplazo completo, pero acá las claves ausentes se OMITEN en vez de
    // mandarse como null. Borrar un campo opcional en una edición puede no
    // persistir si el backend conserva lo que no viene. Reportado como pendiente
    // para el repo Go — no se "arregla" acá sin cambiar el contrato.
    const payload = toCreateExercisePayload({ ...form, minutes: null });
    expect(payload).not.toHaveProperty('minutes');
  });
});

describe('toCompetitionModel', () => {
  test('maps session_instance_id to sessionInstanceId as a string', () => {
    const dto = {
      id: 7, team_id: 5, group_id: null, type: 'route', metric: null,
      start_at: '2026-10-20T10:00:00Z', end_at: null,
      route: null, acceptance_radius_meters: 50,
      participant_user_ids: [1], created_by_user_id: 99, created_by_role: 'trainer',
      status: 'active', approved_by_user_id: null, rejection_reason: null,
      winner_user_ids: [], finished_at: null,
      session_instance_id: 9000,
    };
    expect(toCompetitionModel(dto).sessionInstanceId).toBe('9000');
  });

  test('maps a null session_instance_id (metric competitions) to null', () => {
    const dto = {
      id: 1, team_id: 5, group_id: null, type: 'metric', metric: 'distance',
      start_at: '2026-10-20T10:00:00Z', end_at: '2026-10-27T10:00:00Z',
      route: null, acceptance_radius_meters: null,
      participant_user_ids: [1], created_by_user_id: 99, created_by_role: 'trainer',
      status: 'active', approved_by_user_id: null, rejection_reason: null,
      winner_user_ids: [], finished_at: null,
      session_instance_id: null,
    };
    expect(toCompetitionModel(dto).sessionInstanceId).toBeNull();
  });
});

describe('toCompetitionModel -- route/participants wire shape', () => {
  // Bug real confirmado contra el backend 2026-10-29: `route` viaja como
  // STRING GeoJSON (no objeto) y el campo de participantes se llama
  // `participants` (no `participant_user_ids`) -- los dos nombres que el
  // mock usaba internamente, nunca contrastados contra el backend real.
  test('parsea route desde un string GeoJSON', () => {
    const dto = {
      id: 7, team_id: 5, group_id: null, type: 'route', metric: null,
      start_at: '2026-10-20T10:00:00Z', end_at: null,
      route: JSON.stringify({ type: 'LineString', coordinates: [[-58.365, -34.66], [-58.364, -34.661]] }),
      acceptance_radius_meters: 50, participants: [1, 101],
      created_by_user_id: 99, created_by_role: 'trainer', status: 'active',
      approved_by_user_id: null, rejection_reason: null, winner_user_ids: [], finished_at: null,
    };
    const model = toCompetitionModel(dto);
    expect(model.route).toEqual({ type: 'LineString', coordinates: [[-58.365, -34.66], [-58.364, -34.661]] });
    expect(model.participantUserIds).toEqual(['1', '101']);
  });

  test('route null (type=metric) se mantiene null, no explota parseando', () => {
    const dto = {
      id: 1, team_id: 5, group_id: null, type: 'metric', metric: 'distance',
      start_at: '2026-10-20T10:00:00Z', end_at: '2026-10-27T10:00:00Z',
      route: null, acceptance_radius_meters: null, participants: [1],
      created_by_user_id: 99, created_by_role: 'trainer', status: 'active',
      approved_by_user_id: null, rejection_reason: null, winner_user_ids: [], finished_at: null,
    };
    expect(toCompetitionModel(dto).route).toBeNull();
  });
});

describe('toCompetitionModel -- maxAttempts', () => {
  test('maps max_attempts through for a route competition', () => {
    const dto = {
      id: 7, team_id: 5, group_id: null, type: 'route', metric: null,
      start_at: '2026-10-20T10:00:00Z', end_at: null,
      route: null, acceptance_radius_meters: 50, max_attempts: 3,
      participant_user_ids: [1], created_by_user_id: 99, created_by_role: 'trainer',
      status: 'active', approved_by_user_id: null, rejection_reason: null,
      winner_user_ids: [], finished_at: null, session_instance_id: 9000,
    };
    expect(toCompetitionModel(dto).maxAttempts).toBe(3);
  });

  test('maps a null max_attempts (metric competitions) to null', () => {
    const dto = {
      id: 1, team_id: 5, group_id: null, type: 'metric', metric: 'distance',
      start_at: '2026-10-20T10:00:00Z', end_at: '2026-10-27T10:00:00Z',
      route: null, acceptance_radius_meters: null, max_attempts: null,
      participant_user_ids: [1], created_by_user_id: 99, created_by_role: 'trainer',
      status: 'active', approved_by_user_id: null, rejection_reason: null,
      winner_user_ids: [], finished_at: null, session_instance_id: null,
    };
    expect(toCompetitionModel(dto).maxAttempts).toBeNull();
  });
});

describe('toCompetitionDetailModel -- progress de type=route', () => {
  test('carga complianceRatio/durationMs/sessionInstanceId para type=route', () => {
    const dto = {
      id: 7, team_id: 5, group_id: null, type: 'route', metric: null,
      start_at: '2026-10-20T10:00:00Z', end_at: null,
      route: null, acceptance_radius_meters: 50, max_attempts: 3,
      participant_user_ids: [101], created_by_user_id: 99, created_by_role: 'trainer',
      status: 'active', approved_by_user_id: null, rejection_reason: null,
      winner_user_ids: [], finished_at: null, session_instance_id: 9000,
      progress: [{ user_id: 101, value: null, compliance_ratio: 94.2, duration_ms: 107000, session_instance_id: 9000 }],
    };
    const entry = toCompetitionDetailModel(dto).progress[0];
    expect(entry.userId).toBe('101');
    expect(entry.complianceRatio).toBe(94.2);
    expect(entry.durationMs).toBe(107000);
    expect(entry.sessionInstanceId).toBe('9000');
  });

  test('sin intentos (atleta sin registro) -- los 3 campos son null', () => {
    const dto = {
      id: 7, team_id: 5, group_id: null, type: 'route', metric: null,
      start_at: '2026-10-20T10:00:00Z', end_at: null,
      route: null, acceptance_radius_meters: 50, max_attempts: 3,
      participant_user_ids: [102], created_by_user_id: 99, created_by_role: 'trainer',
      status: 'active', approved_by_user_id: null, rejection_reason: null,
      winner_user_ids: [], finished_at: null, session_instance_id: 9000,
      progress: [{ user_id: 102, value: null, compliance_ratio: null, duration_ms: null, session_instance_id: null }],
    };
    const entry = toCompetitionDetailModel(dto).progress[0];
    expect(entry.complianceRatio).toBeNull();
    expect(entry.durationMs).toBeNull();
    expect(entry.sessionInstanceId).toBeNull();
    expect(entry.hasAttempt).toBe(false);
  });

  test('hasAttempt distingue "intentó sin compliance calculable" de "nunca intentó"', () => {
    const dto = {
      id: 7, team_id: 5, group_id: null, type: 'route', metric: null,
      start_at: '2026-10-20T10:00:00Z', end_at: null,
      route: null, acceptance_radius_meters: 50, max_attempts: 3,
      participant_user_ids: [1], created_by_user_id: 99, created_by_role: 'trainer',
      status: 'active', approved_by_user_id: null, rejection_reason: null,
      winner_user_ids: [], finished_at: null, session_instance_id: 9000,
      progress: [{ user_id: 1, value: null, compliance_ratio: null, duration_ms: null, session_instance_id: null, has_attempt: true }],
    };
    const entry = toCompetitionDetailModel(dto).progress[0];
    expect(entry.complianceRatio).toBeNull();
    expect(entry.hasAttempt).toBe(true);
  });
});

describe('toCompetitionAttemptListModel', () => {
  test('mapea cada intento, ids a string', () => {
    const list = [{
      id: 9000, session_instance_id: 9000, status: 'finished',
      started_at: '2026-10-18T14:02:00Z', ended_at: '2026-10-18T14:03:47Z',
      distance_meters: 287, duration_ms: 107000, compliance_ratio: 94.2,
    }];
    const [entry] = toCompetitionAttemptListModel(list);
    expect(entry.runnerSessionId).toBe('9000');
    expect(entry.sessionInstanceId).toBe('9000');
    expect(entry.status).toBe('finished');
    expect(entry.finishedAt).toBe('2026-10-18T14:03:47Z');
    expect(entry.distanceMeters).toBe(287);
    expect(entry.durationMs).toBe(107000);
    expect(entry.complianceRatio).toBe(94.2);
  });

  test('lista vacía -> array vacío', () => {
    expect(toCompetitionAttemptListModel([])).toEqual([]);
  });
});

describe('toCreateCompetitionPayload -- max_attempts', () => {
  test('incluye max_attempts cuando type=route', () => {
    const payload = toCreateCompetitionPayload({
      type: 'route', startAt: '2026-11-01', route: { type: 'LineString', coordinates: [] },
      acceptanceRadiusMeters: '50', maxAttempts: '3', participantUserIds: ['1', '2'],
    });
    expect(payload.max_attempts).toBe(3);
  });

  test('no incluye max_attempts cuando type=metric', () => {
    const payload = toCreateCompetitionPayload({
      type: 'metric', startAt: '2026-11-01', metric: 'distance', endAt: '2026-11-07',
      participantUserIds: ['1', '2'],
    });
    expect(payload).not.toHaveProperty('max_attempts');
  });

  test('vacío (dato extra opcional) -> null, sin límite -- confirmado por backend 2026-10-23', () => {
    const payload = toCreateCompetitionPayload({
      type: 'route', startAt: '2026-11-01', route: { type: 'LineString', coordinates: [] },
      acceptanceRadiusMeters: '50', maxAttempts: '', participantUserIds: ['1', '2'],
    });
    expect(payload.max_attempts).toBeNull();
  });
});

describe('toCreateCompetitionPayload -- start_at/end_at RFC3339', () => {
  // Bug real confirmado contra el backend 2026-10-29: start_at/end_at tipan
  // time.Time del lado Go (`binding:"required"`), que exige RFC3339 completo
  // -- un date-only 'YYYY-MM-DD' (lo que toISODate produce) no parsea y el
  // backend rechaza la creación con 400. Nunca se había probado este flujo
  // contra el backend real, solo contra mocks (que no validan formato).
  test('start_at sale en RFC3339 completo, no date-only', () => {
    const payload = toCreateCompetitionPayload({
      type: 'route', startAt: '2026-11-01', route: { type: 'LineString', coordinates: [] },
      acceptanceRadiusMeters: '50', participantUserIds: ['1', '2'],
    });
    expect(payload.start_at).toBe('2026-11-01T00:00:00.000Z');
  });

  test('end_at (type=metric) también sale en RFC3339 completo', () => {
    const payload = toCreateCompetitionPayload({
      type: 'metric', startAt: '2026-11-01', metric: 'distance', endAt: '2026-11-07',
      participantUserIds: ['1', '2'],
    });
    expect(payload.start_at).toBe('2026-11-01T00:00:00.000Z');
    expect(payload.end_at).toBe('2026-11-07T00:00:00.000Z');
  });
});

describe('toCreateCompetitionPayload -- participants/route_geojson wire shape', () => {
  // Bug real confirmado contra el backend 2026-10-29: "Field validation for
  // 'ParticipantIDs' failed on the 'required' tag" al crear con el form
  // completo -- el campo real es `participants`, no `participant_user_ids`;
  // `route` real es `route_geojson`, un string, no un objeto anidado.
  test('manda participants (no participant_user_ids), ids a Number', () => {
    const payload = toCreateCompetitionPayload({
      type: 'metric', startAt: '2026-11-01', metric: 'distance', endAt: '2026-11-07',
      participantUserIds: ['1', '2'],
    });
    expect(payload.participants).toEqual([1, 2]);
    expect(payload).not.toHaveProperty('participant_user_ids');
  });

  test('manda route_geojson como string serializado (no route objeto)', () => {
    const route = { type: 'LineString', coordinates: [[-58.365, -34.66], [-58.364, -34.661]] };
    const payload = toCreateCompetitionPayload({
      type: 'route', startAt: '2026-11-01', route, acceptanceRadiusMeters: '50', participantUserIds: ['1', '2'],
    });
    expect(payload.route_geojson).toBe(JSON.stringify(route));
    expect(payload).not.toHaveProperty('route');
  });
});
