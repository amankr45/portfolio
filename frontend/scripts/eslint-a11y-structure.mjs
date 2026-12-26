const HEADING_TAGS = new Map([
  ['h1', 1],
  ['h2', 2],
  ['h3', 3],
  ['h4', 4],
  ['h5', 5],
  ['h6', 6],
]);

const GENERIC_CONTAINERS = new Set(['div', 'span']);
const INVALID_LABEL_ROLES = new Set(['', 'none', 'presentation', 'generic']);
const DEFAULT_HEADING_COMPONENTS = {
  SectionHeader: 2,
};

function getJsxTagName(openingElement) {
  if (!openingElement || !openingElement.name) return null;
  if (openingElement.name.type === 'JSXIdentifier') {
    return openingElement.name.name;
  }
  return null;
}

function getJsxAttribute(openingElement, attrName) {
  if (!openingElement || !Array.isArray(openingElement.attributes)) return null;
  return (
    openingElement.attributes.find(
      (attr) =>
        attr.type === 'JSXAttribute' &&
        attr.name?.type === 'JSXIdentifier' &&
        attr.name.name === attrName
    ) || null
  );
}

function getStaticAttributeString(attr) {
  if (!attr || !attr.value) return null;
  if (attr.value.type === 'Literal' && typeof attr.value.value === 'string') {
    return attr.value.value.trim();
  }
  if (attr.value.type === 'JSXExpressionContainer') {
    const expr = attr.value.expression;
    if (expr.type === 'Literal' && typeof expr.value === 'string') {
      return expr.value.trim();
    }
    if (expr.type === 'TemplateLiteral' && expr.expressions.length === 0) {
      return (expr.quasis[0]?.value?.cooked ?? '').trim();
    }
    // Dynamic expression (e.g. template literal or variable) is treated as non-empty
    if (expr.type !== 'JSXEmptyExpression') {
      return '__dynamic__';
    }
  }
  return null;
}

function hasNonEmptyAttribute(openingElement, attrName) {
  const attr = getJsxAttribute(openingElement, attrName);
  if (!attr) return false;
  const val = getStaticAttributeString(attr);
  return typeof val === 'string' && val.length > 0;
}

function getHeadingLevel(openingElement, headingComponents) {
  const tagName = getJsxTagName(openingElement);
  if (!tagName) return null;
  if (HEADING_TAGS.has(tagName)) {
    return HEADING_TAGS.get(tagName);
  }
  if (Object.hasOwn(headingComponents, tagName)) {
    const level = Number(headingComponents[tagName]);
    if (Number.isInteger(level) && level >= 1 && level <= 6) {
      return level;
    }
  }
  return null;
}

function isJsxNode(node) {
  return node && (node.type === 'JSXElement' || node.type === 'JSXFragment');
}

function collectJsxBranchesFromExpression(expr, visitor) {
  if (!expr || typeof expr !== 'object') return;
  if (isJsxNode(expr)) {
    visitor(expr);
    return;
  }

  switch (expr.type) {
    case 'LogicalExpression':
      collectJsxBranchesFromExpression(expr.left, visitor);
      collectJsxBranchesFromExpression(expr.right, visitor);
      break;
    case 'ConditionalExpression':
      collectJsxBranchesFromExpression(expr.consequent, visitor);
      collectJsxBranchesFromExpression(expr.alternate, visitor);
      break;
    case 'CallExpression':
      // e.g. items.map((item) => (<div ... />))
      for (const arg of expr.arguments || []) {
        if (
          arg.type === 'ArrowFunctionExpression' ||
          arg.type === 'FunctionExpression'
        ) {
          if (isJsxNode(arg.body)) {
            visitor(arg.body);
          } else if (arg.body?.type === 'BlockStatement') {
            for (const stmt of arg.body.body) {
              if (stmt.type === 'ReturnStatement' && stmt.argument) {
                collectJsxBranchesFromExpression(stmt.argument, visitor);
              }
            }
          } else {
            collectJsxBranchesFromExpression(arg.body, visitor);
          }
        }
      }
      break;
    case 'ArrayExpression':
      for (const elem of expr.elements || []) {
        collectJsxBranchesFromExpression(elem, visitor);
      }
      break;
    default:
      break;
  }
}

const sequentialHeadingsRule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Enforce sequential heading hierarchy without skipped heading levels (WCAG 2.2 SC 1.3.1)',
    },
    schema: [
      {
        type: 'object',
        properties: {
          headingComponents: {
            type: 'object',
            additionalProperties: { type: 'integer', minimum: 1, maximum: 6 },
          },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      skippedHeading:
        'Skipped heading level: <{{current}}> cannot follow <h{{previous}}> without an intermediate <h{{expected}}>.',
    },
  },
  create(context) {
    const options = context.options[0] || {};
    const headingComponents = {
      ...DEFAULT_HEADING_COMPONENTS,
      ...(options.headingComponents || {}),
    };

    function checkJsxTree(node, inheritedLevel) {
      let currentLevel = inheritedLevel;
      let sawH1 = false;

      if (node.type === 'JSXElement') {
        const tagName = getJsxTagName(node.openingElement);
        const level = getHeadingLevel(node.openingElement, headingComponents);

        if (level !== null) {
          if (currentLevel !== null && level > currentLevel + 1) {
            context.report({
              node: node.openingElement,
              messageId: 'skippedHeading',
              data: {
                current: tagName,
                previous: String(currentLevel),
                expected: String(currentLevel + 1),
              },
            });
          }
          return {
            directHeadingLevel: level,
            sawH1: level === 1,
          };
        }

        // For an <aside> complementary landmark, start from the enclosing level
        // rather than a sibling column's headings.
        const childBaseLevel = currentLevel;
        for (const child of node.children || []) {
          if (child.type === 'JSXElement' || child.type === 'JSXFragment') {
            const childResult = checkJsxTree(child, currentLevel);
            if (childResult.sawH1) {
              sawH1 = true;
            }
            if (childResult.directHeadingLevel !== null) {
              currentLevel = childResult.directHeadingLevel;
            } else if (childResult.sawH1) {
              currentLevel = 1;
            }
          } else if (child.type === 'JSXExpressionContainer') {
            collectJsxBranchesFromExpression(child.expression, (jsxBranch) => {
              const branchResult = checkJsxTree(jsxBranch, currentLevel);
              if (branchResult.sawH1) {
                sawH1 = true;
              }
              if (branchResult.directHeadingLevel !== null) {
                currentLevel = branchResult.directHeadingLevel;
              } else if (branchResult.sawH1) {
                currentLevel = 1;
              }
            });
          }
        }

        return {
          directHeadingLevel: null,
          sawH1: sawH1 || tagName === 'h1',
        };
      }

      if (node.type === 'JSXFragment') {
        for (const child of node.children || []) {
          if (child.type === 'JSXElement' || child.type === 'JSXFragment') {
            const childResult = checkJsxTree(child, currentLevel);
            if (childResult.sawH1) {
              sawH1 = true;
            }
            if (childResult.directHeadingLevel !== null) {
              currentLevel = childResult.directHeadingLevel;
            } else if (childResult.sawH1) {
              currentLevel = 1;
            }
          } else if (child.type === 'JSXExpressionContainer') {
            collectJsxBranchesFromExpression(child.expression, (jsxBranch) => {
              const branchResult = checkJsxTree(jsxBranch, currentLevel);
              if (branchResult.sawH1) {
                sawH1 = true;
              }
              if (branchResult.directHeadingLevel !== null) {
                currentLevel = branchResult.directHeadingLevel;
              } else if (branchResult.sawH1) {
                currentLevel = 1;
              }
            });
          }
        }
      }

      return { directHeadingLevel: null, sawH1 };
    }

    function isTopLevelJsxRoot(node) {
      const parent = node.parent;
      if (!parent) return true;
      if (
        parent.type === 'JSXElement' ||
        parent.type === 'JSXFragment' ||
        parent.type === 'JSXExpressionContainer'
      ) {
        return false;
      }
      // Avoid double-checking JSX returned inside an array `.map()` callback inside JSX
      let ancestor = parent;
      while (ancestor) {
        if (ancestor.type === 'JSXExpressionContainer') {
          return false;
        }
        if (
          ancestor.type === 'FunctionDeclaration' ||
          ancestor.type === 'VariableDeclarator' ||
          ancestor.type === 'ExportDefaultDeclaration'
        ) {
          break;
        }
        ancestor = ancestor.parent;
      }
      return true;
    }

    return {
      JSXElement(node) {
        if (isTopLevelJsxRoot(node)) {
          checkJsxTree(node, null);
        }
      },
      JSXFragment(node) {
        if (isTopLevelJsxRoot(node)) {
          checkJsxTree(node, null);
        }
      },
    };
  },
};

const noRolelessDivAriaLabelRule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow aria-label or aria-labelledby on generic div/span elements without a valid role (WCAG 2.2 SC 4.1.2)',
    },
    schema: [],
    messages: {
      rolelessContainerLabel:
        'Avoid placing "{{attr}}" on a generic <{{tag}}> without a valid landmark or widget role (use a semantic landmark such as <section> or add a valid role attribute).',
    },
  },
  create(context) {
    return {
      JSXOpeningElement(node) {
        const tagName = getJsxTagName(node);
        if (!tagName || !GENERIC_CONTAINERS.has(tagName)) return;

        const labelAttr =
          getJsxAttribute(node, 'aria-label') ||
          getJsxAttribute(node, 'aria-labelledby');
        if (!labelAttr) return;

        const roleAttr = getJsxAttribute(node, 'role');
        const roleValue = getStaticAttributeString(roleAttr);
        const hasValidRole =
          typeof roleValue === 'string' &&
          !INVALID_LABEL_ROLES.has(roleValue.toLowerCase());

        if (!hasValidRole) {
          context.report({
            node,
            messageId: 'rolelessContainerLabel',
            data: {
              attr: labelAttr.name.name,
              tag: tagName,
            },
          });
        }
      },
    };
  },
};

const requireAsideLabelRule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Require complementary <aside> landmarks to expose an accessible name via aria-label or aria-labelledby (WCAG 2.2 SC 1.3.1 / 4.1.2)',
    },
    schema: [],
    messages: {
      missingAsideLabel:
        '<aside> landmark must include a non-empty aria-label or aria-labelledby attribute.',
    },
  },
  create(context) {
    return {
      JSXOpeningElement(node) {
        const tagName = getJsxTagName(node);
        if (tagName !== 'aside') return;

        const hasLabel =
          hasNonEmptyAttribute(node, 'aria-label') ||
          hasNonEmptyAttribute(node, 'aria-labelledby');

        if (!hasLabel) {
          context.report({
            node,
            messageId: 'missingAsideLabel',
          });
        }
      },
    };
  },
};

export default {
  rules: {
    'sequential-headings': sequentialHeadingsRule,
    'no-roleless-div-aria-label': noRolelessDivAriaLabelRule,
    'require-aside-label': requireAsideLabelRule,
  },
};
