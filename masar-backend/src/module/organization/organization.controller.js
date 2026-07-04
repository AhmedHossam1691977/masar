import { Branch, Organization } from "../../../database/models/index.js";
import { logActivity } from "../../services/audit.service.js";

const normalizeNullableText = (value) => (value === "" ? null : value);

const buildOrganizationPayload = (body) => ({
  ...body,
  taxNumber: normalizeNullableText(body.taxNumber),
  commercialRegister: normalizeNullableText(body.commercialRegister),
});

const getCompanyWithBranches = () =>
  Organization.findOne({
    include: [{ model: Branch, as: "branches" }],
    order: [
      ["id", "ASC"],
      [{ model: Branch, as: "branches" }, "id", "ASC"],
    ],
  });

export const getOrganization = async (req, res, next) => {
  try {
    const organization = await getCompanyWithBranches();

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: { organization },
    });
  } catch (error) {
    return next(error);
  }
};

export const saveOrganization = async (req, res, next) => {
  try {
    let organization = await Organization.findOne({ order: [["id", "ASC"]] });
    const created = !organization;
    const oldValue = organization?.toJSON?.() || null;

    if (organization) {
      await organization.update(buildOrganizationPayload(req.body));
    } else {
      organization = await Organization.create(buildOrganizationPayload(req.body));
    }

    await Branch.update({ organizationId: organization.id }, { where: { organizationId: null } });
    await logActivity(req, {
      action: created ? "created" : "updated",
      module: "organization",
      targetType: "organization",
      targetId: organization.id,
      oldValue,
      newValue: organization,
    });

    const organizationWithBranches = await getCompanyWithBranches();

    return res.status(created ? 201 : 200).json({
      meta: { status: created ? 201 : 200, success: true },
      data: { organization: organizationWithBranches },
    });
  } catch (error) {
    return next(error);
  }
};
