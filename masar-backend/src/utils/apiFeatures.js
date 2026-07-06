import { Op, Sequelize } from "sequelize";

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const DEFAULT_EXCLUDED_ATTRIBUTES = [
  "password",
  "resetCode",
];

const RESERVED_QUERY_FIELDS = [
  "page",
  "sort",
  "fields",
  "keyword",
  "limit",
  "include",
  "age_min",
  "age_max",
  "salary_min",
  "salary_max",
  "contract_department_id",
  "department_id",
  "has_contract",
  "has_experience",
  "employees_only",
  "employee_age_min",
  "employee_age_max",
  "from_year",
  "to_year",
  "period",
  "month",
  "year",
];

const OPERATOR_ALIASES = {
  gt: Op.gt,
  gte: Op.gte,
  lt: Op.lt,
  lte: Op.lte,
  ne: Op.ne,
  eq: Op.eq,
  in: Op.in,
  notIn: Op.notIn,
  like: Op.like,
  between: Op.between,
};

const SENSITIVE_FIELDS = new Set(DEFAULT_EXCLUDED_ATTRIBUTES);

const toArray = (value) => {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [value];
};

const normalizePrimitive = (value) => {
  if (value === "true") return true;
  if (value === "false") return false;
  if (value === "null") return null;
  if (value === "undefined") return undefined;

  return value;
};

export class ApiFeatures {
  constructor(searchQuery = {}, model = null) {
    this.searchQuery = { ...searchQuery };
    this.model = model;
    this.queryOptions = {
      where: {},
      order: [],
      limit: DEFAULT_LIMIT,
      offset: 0,
      attributes: { exclude: [...DEFAULT_EXCLUDED_ATTRIBUTES] },
      distinct: true,
    };
    this.pageNumber = DEFAULT_PAGE;
    this.pageLimit = DEFAULT_LIMIT;
    this.searchFields = [];
  }

  get modelAttributes() {
    return this.model?.rawAttributes || {};
  }

  resolveAttribute(field) {
    if (!field || typeof field !== "string") {
      return null;
    }

    const cleanField = field.trim();

    if (cleanField.startsWith("$") && cleanField.endsWith("$")) {
      return cleanField;
    }

    if (this.modelAttributes[cleanField]) {
      return cleanField;
    }

    const matchingAttribute = Object.entries(this.modelAttributes).find(([, definition]) => definition.field === cleanField);

    return matchingAttribute?.[0] || cleanField;
  }

  isAllowedAttribute(field) {
    const resolvedField = this.resolveAttribute(field);

    if (!resolvedField || SENSITIVE_FIELDS.has(resolvedField)) {
      return false;
    }

    if (resolvedField.startsWith("$") && resolvedField.endsWith("$")) {
      return true;
    }

    return !this.model || Boolean(this.modelAttributes[resolvedField]);
  }

  getColumnName(field) {
    const resolvedField = this.resolveAttribute(field);

    if (!resolvedField) {
      return null;
    }

    if (resolvedField.startsWith("$") && resolvedField.endsWith("$")) {
      return resolvedField.replace(/\$/g, "");
    }

    return this.modelAttributes[resolvedField]?.field || resolvedField;
  }

  pagination() {
    const requestedPage = Number(this.searchQuery.page);
    const requestedLimit = Number(this.searchQuery.limit);

    const pageNumber = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : DEFAULT_PAGE;
    const pageLimit =
      Number.isFinite(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, MAX_LIMIT) : DEFAULT_LIMIT;

    this.pageNumber = pageNumber;
    this.pageLimit = pageLimit;
    this.queryOptions.limit = pageLimit;
    this.queryOptions.offset = (pageNumber - 1) * pageLimit;

    return this;
  }

  filter() {
    const filterObj = { ...this.searchQuery };
    const parsedFilter = {};

    RESERVED_QUERY_FIELDS.forEach((field) => delete filterObj[field]);

    Object.keys(filterObj).forEach((key) => {
      const attribute = this.resolveAttribute(key);
      const value = filterObj[key];

      if (!this.isAllowedAttribute(attribute)) {
        return;
      }

      if (!value || typeof value !== "object" || Array.isArray(value)) {
        parsedFilter[attribute] = normalizePrimitive(value);
        return;
      }

      Object.keys(value).forEach((operatorKey) => {
        const operator = OPERATOR_ALIASES[operatorKey];

        if (!operator) {
          return;
        }

        if (!parsedFilter[attribute]) {
          parsedFilter[attribute] = {};
        }

        parsedFilter[attribute][operator] = ["in", "notIn", "between"].includes(operatorKey)
          ? toArray(value[operatorKey]).map(normalizePrimitive)
          : normalizePrimitive(value[operatorKey]);
      });
    });

    this.queryOptions.where = {
      ...this.queryOptions.where,
      ...parsedFilter,
    };

    return this;
  }

  sort() {
    if (!this.searchQuery.sort) {
      return this;
    }

    const sortBy = String(this.searchQuery.sort).trim();

    if (sortBy === "date") {
      this.queryOptions.order = [["createdAt", "DESC"]];
      return this;
    }

    if (sortBy === "period") {
      this.queryOptions.order = [
        ["year", "DESC"],
        ["month", "DESC"],
      ];
      return this;
    }

    if (sortBy === "name") {
      if (this.isAllowedAttribute("name")) {
        this.queryOptions.order = [["name", "ASC"]];
      }
      return this;
    }

    this.queryOptions.order = sortBy
      .split(",")
      .map((field) => field.trim())
      .filter(Boolean)
      .map((field) => {
        const direction = field.startsWith("-") ? "DESC" : "ASC";
        const fieldName = field.startsWith("-") ? field.slice(1) : field;
        const attribute = this.resolveAttribute(fieldName);

        if (!this.isAllowedAttribute(attribute)) {
          return null;
        }

        if (field.startsWith("-")) {
          return [attribute, direction];
        }

        return [attribute, direction];
      })
      .filter(Boolean);

    return this;
  }

  fields() {
    if (!this.searchQuery.fields) {
      return this;
    }

    const fields = String(this.searchQuery.fields)
      .split(",")
      .map((field) => field.trim())
      .filter(Boolean);

    this.queryOptions.attributes = {
      exclude: [...new Set([...DEFAULT_EXCLUDED_ATTRIBUTES, ...fields.map((field) => this.resolveAttribute(field)).filter(Boolean)])],
    };

    return this;
  }

  search(fields = ["name"]) {
    this.searchFields = fields.filter((field) => this.isAllowedAttribute(field));

    if (!this.searchQuery.keyword || this.searchFields.length === 0) {
      return this;
    }

    const keyword = String(this.searchQuery.keyword).trim();

    if (!keyword) {
      return this;
    }

    this.queryOptions.where = {
      ...this.queryOptions.where,
      [Op.or]: this.searchFields.map((field) => {
        const columnName = this.getColumnName(field);
        const colPath = this.model ? `${this.model.name}.${columnName}` : columnName;

        return Sequelize.where(Sequelize.cast(Sequelize.col(colPath), "CHAR"), {
          [Op.like]: `%${keyword}%`,
        });
      }),
    };

    return this;
  }

  getPaginationMeta(totalItems = 0) {
    const totalPages = Math.ceil(totalItems / this.pageLimit) || 1;

    return {
      page: this.pageNumber,
      limit: this.pageLimit,
      totalItems,
      totalPages,
      hasNextPage: this.pageNumber < totalPages,
      hasPrevPage: this.pageNumber > 1,
    };
  }

  getOptions() {
    return this.queryOptions;
  }
}

export default ApiFeatures;
